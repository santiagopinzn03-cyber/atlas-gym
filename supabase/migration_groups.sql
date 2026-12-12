-- Atlas: grupos / equipo (v1)
-- Migración aditiva: no modifica datos existentes.
-- Cómo aplicar:
-- 1) Supabase Dashboard > SQL Editor > pegar y ejecutar este archivo.
-- 2) O con CLI: supabase db query < supabase/migration_groups.sql
-- Requiere las tablas existentes: series_registro, notas_entrenamiento, ejercicios_personalizados.

begin;

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1) Perfiles visibles entre miembros (no expone auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null default 'Atleta',
  avatar_url text,
  actualizado_en timestamptz not null default now()
);

alter table public.perfiles enable row level security;

-- ---------------------------------------------------------------------------
-- 2) Grupos
-- ---------------------------------------------------------------------------
create table if not exists public.grupos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(trim(nombre)) between 2 and 60),
  tipo text not null default 'amigos' check (tipo in ('amigos', 'coach')),
  codigo_invitacion text not null,
  creado_por uuid not null references auth.users (id) on delete cascade,
  creado_en timestamptz not null default now(),
  constraint grupos_codigo_invitacion_key unique (codigo_invitacion)
);

create index if not exists grupos_codigo_idx on public.grupos (codigo_invitacion);
alter table public.grupos enable row level security;

-- ---------------------------------------------------------------------------
-- 3) Miembros (v1: un grupo activo por usuario)
-- ---------------------------------------------------------------------------
create table if not exists public.miembros_grupo (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references public.grupos (id) on delete cascade,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  rol text not null default 'miembro' check (rol in ('coach', 'miembro')),
  -- En grupos "coach": autoriza a un miembro a ver detalle de otros.
  -- En grupos "amigos" el detalle es visible para todos por defecto (regla en RLS/función).
  puede_ver_detalle boolean not null default false,
  -- Coordinación (estado actual)
  estado_hoy text not null default 'pendiente'
    check (estado_hoy in ('pendiente', 'disponible', 'entrenando_hoy', 'no_hoy')),
  grupo_muscular_hoy text,
  hora_hoy text,
  mensaje_estado text,
  estado_fecha date not null default current_date,
  unido_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  constraint miembros_grupo_grupo_usuario_key unique (grupo_id, usuario_id),
  constraint miembros_grupo_usuario_unico_key unique (usuario_id), -- v1: un grupo activo por usuario
  constraint miembros_grupo_mensaje_estado_len check (char_length(coalesce(mensaje_estado, '')) <= 120),
  constraint miembros_grupo_grupo_muscular_len check (char_length(coalesce(grupo_muscular_hoy, '')) <= 40),
  constraint miembros_grupo_hora_len check (char_length(coalesce(hora_hoy, '')) <= 20)
);

create index if not exists miembros_grupo_usuario_idx on public.miembros_grupo (usuario_id);
create index if not exists miembros_grupo_grupo_idx on public.miembros_grupo (grupo_id);
alter table public.miembros_grupo enable row level security;

-- ---------------------------------------------------------------------------
-- 4) Indicación del coach (una actual por miembro, actualizable)
-- ---------------------------------------------------------------------------
create table if not exists public.indicaciones_coach (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references public.grupos (id) on delete cascade,
  coach_id uuid not null references auth.users (id) on delete cascade,
  miembro_id uuid not null references auth.users (id) on delete cascade,
  contenido text not null default '',
  actualizado_en timestamptz not null default now(),
  creado_en timestamptz not null default now(),
  constraint indicaciones_coach_grupo_miembro_key unique (grupo_id, miembro_id),
  constraint indicaciones_coach_contenido_len check (char_length(trim(contenido)) between 1 and 500)
);

create index if not exists indicaciones_miembro_idx
  on public.indicaciones_coach (grupo_id, miembro_id, actualizado_en desc);
alter table public.indicaciones_coach enable row level security;

-- ---------------------------------------------------------------------------
-- 5) Helpers SECURITY DEFINER (evitan recursión en RLS)
-- ---------------------------------------------------------------------------
create or replace function public.es_miembro_grupo(_grupo_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.miembros_grupo m
    where m.grupo_id = _grupo_id
      and m.usuario_id = auth.uid()
  );
$$;

create or replace function public.es_coach_grupo(_grupo_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.miembros_grupo m
    where m.grupo_id = _grupo_id
      and m.usuario_id = auth.uid()
      and m.rol = 'coach'
  );
$$;

-- Puede ver el DETALLE (series/notas) de _target.
-- Reglas:
-- - el propio usuario
-- - en grupo "amigos": cualquier integrante del mismo grupo
-- - en grupo "coach": coach o miembro autorizado (puede_ver_detalle=true) del mismo grupo
create or replace function public.puede_ver_detalle_miembro(_target uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select
    auth.uid() = _target
    or exists (
      select 1
      from public.miembros_grupo yo
      join public.miembros_grupo el
        on el.grupo_id = yo.grupo_id
       and el.usuario_id = _target
      join public.grupos g
        on g.id = yo.grupo_id
      where yo.usuario_id = auth.uid()
        and (
          g.tipo = 'amigos'
          or yo.rol = 'coach'
          or yo.puede_ver_detalle = true
        )
    );
$$;

-- Comparte algún grupo con _target (para mostrar perfil/nombre).
create or replace function public.comparte_grupo_con(_target uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select
    auth.uid() = _target
    or exists (
      select 1
      from public.miembros_grupo yo
      join public.miembros_grupo el
        on el.grupo_id = yo.grupo_id
       and el.usuario_id = _target
      where yo.usuario_id = auth.uid()
    );
$$;

revoke all on function public.es_miembro_grupo(uuid) from public;
revoke all on function public.es_coach_grupo(uuid) from public;
revoke all on function public.puede_ver_detalle_miembro(uuid) from public;
revoke all on function public.comparte_grupo_con(uuid) from public;
grant execute on function public.es_miembro_grupo(uuid) to authenticated;
grant execute on function public.es_coach_grupo(uuid) to authenticated;
grant execute on function public.puede_ver_detalle_miembro(uuid) to authenticated;
grant execute on function public.comparte_grupo_con(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 6) Utilidad: código de invitación
-- ---------------------------------------------------------------------------
create or replace function public.generar_codigo_grupo()
returns text
language sql volatile
as $$
  select upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
$$;

revoke all on function public.generar_codigo_grupo() from public;
grant execute on function public.generar_codigo_grupo() to authenticated;

-- ---------------------------------------------------------------------------
-- 7) RLS: perfiles
-- ---------------------------------------------------------------------------
drop policy if exists perfiles_select on public.perfiles;
create policy perfiles_select on public.perfiles
  for select to authenticated
  using (public.comparte_grupo_con(id));

drop policy if exists perfiles_insert_propio on public.perfiles;
create policy perfiles_insert_propio on public.perfiles
  for insert to authenticated
  with check (auth.uid() = id);

drop policy if exists perfiles_update_propio on public.perfiles;
create policy perfiles_update_propio on public.perfiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ---------------------------------------------------------------------------
-- 8) RLS: grupos
-- ---------------------------------------------------------------------------
drop policy if exists grupos_select_miembro on public.grupos;
create policy grupos_select_miembro on public.grupos
  for select to authenticated
  using (public.es_miembro_grupo(id));

drop policy if exists grupos_insert_creador on public.grupos;
create policy grupos_insert_creador on public.grupos
  for insert to authenticated
  with check (auth.uid() = creado_por);

drop policy if exists grupos_update_coach on public.grupos;
create policy grupos_update_coach on public.grupos
  for update to authenticated
  using (public.es_coach_grupo(id))
  with check (public.es_coach_grupo(id));

drop policy if exists grupos_delete_creador on public.grupos;
create policy grupos_delete_creador on public.grupos
  for delete to authenticated
  using (auth.uid() = creado_por);

-- ---------------------------------------------------------------------------
-- 9) RLS: miembros_grupo
-- ---------------------------------------------------------------------------
drop policy if exists miembros_select_mismo_grupo on public.miembros_grupo;
create policy miembros_select_mismo_grupo on public.miembros_grupo
  for select to authenticated
  using (public.es_miembro_grupo(grupo_id));

-- Insert propio: para crear grupo (coach) o unirse (miembro).
-- La RPC de unión por código también cubre el alta segura.
drop policy if exists miembros_insert_self on public.miembros_grupo;
create policy miembros_insert_self on public.miembros_grupo
  for insert to authenticated
  with check (auth.uid() = usuario_id);

-- Update: el miembro actualiza su coordinación; el coach gestiona permisos/rol.
drop policy if exists miembros_update_self_o_coach on public.miembros_grupo;
create policy miembros_update_self_o_coach on public.miembros_grupo
  for update to authenticated
  using (auth.uid() = usuario_id or public.es_coach_grupo(grupo_id))
  with check (auth.uid() = usuario_id or public.es_coach_grupo(grupo_id));

drop policy if exists miembros_delete_self_o_coach on public.miembros_grupo;
create policy miembros_delete_self_o_coach on public.miembros_grupo
  for delete to authenticated
  using (auth.uid() = usuario_id or public.es_coach_grupo(grupo_id));

-- Evita que un miembro se auto-asigne rol/permisos o cambie de grupo.
create or replace function public.proteger_cambios_miembro_grupo()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if auth.uid() is distinct from old.usuario_id and not public.es_coach_grupo(old.grupo_id) then
    raise exception 'No autorizado';
  end if;

  if not public.es_coach_grupo(old.grupo_id) then
    if new.rol is distinct from old.rol
      or new.puede_ver_detalle is distinct from old.puede_ver_detalle
      or new.grupo_id is distinct from old.grupo_id
      or new.usuario_id is distinct from old.usuario_id then
      raise exception 'Solo el coach puede cambiar roles o permisos';
    end if;
  end if;

  new.actualizado_en := now();
  return new;
end;
$$;

drop trigger if exists trg_proteger_cambios_miembro_grupo on public.miembros_grupo;
create trigger trg_proteger_cambios_miembro_grupo
  before update on public.miembros_grupo
  for each row execute procedure public.proteger_cambios_miembro_grupo();

-- ---------------------------------------------------------------------------
-- 10) RLS: indicaciones_coach
--    Visible para: coach(es)/autorizados con acceso al grupo y el miembro destinatario.
--    Escritura: coach o miembro autorizado en el mismo grupo.
-- ---------------------------------------------------------------------------
drop policy if exists indicaciones_select on public.indicaciones_coach;
create policy indicaciones_select on public.indicaciones_coach
  for select to authenticated
  using (
    public.es_miembro_grupo(grupo_id)
    and (
      auth.uid() = miembro_id
      or auth.uid() = coach_id
      or public.es_coach_grupo(grupo_id)
    )
  );

drop policy if exists indicaciones_insert_coach on public.indicaciones_coach;
create policy indicaciones_insert_coach on public.indicaciones_coach
  for insert to authenticated
  with check (
    auth.uid() = coach_id
    and public.es_miembro_grupo(grupo_id)
    and (
      public.es_coach_grupo(grupo_id)
      or exists (
        select 1 from public.miembros_grupo m
        where m.grupo_id = indicaciones_coach.grupo_id
          and m.usuario_id = auth.uid()
          and m.puede_ver_detalle = true
      )
    )
  );

drop policy if exists indicaciones_update_coach on public.indicaciones_coach;
create policy indicaciones_update_coach on public.indicaciones_coach
  for update to authenticated
  using (
    auth.uid() = coach_id
    or public.es_coach_grupo(grupo_id)
  )
  with check (
    public.es_miembro_grupo(grupo_id)
    and (auth.uid() = coach_id or public.es_coach_grupo(grupo_id))
  );

drop policy if exists indicaciones_delete_coach on public.indicaciones_coach;
create policy indicaciones_delete_coach on public.indicaciones_coach
  for delete to authenticated
  using (auth.uid() = coach_id or public.es_coach_grupo(grupo_id));

-- ---------------------------------------------------------------------------
-- 11) EXTENSIÓN RLS de tablas existentes (detalle: solo lectura)
--     Mantiene dueño + agrega lectura según regla de grupo (amigos/coach/autorizado).
--     NO se amplían políticas de insert/update/delete.
-- ---------------------------------------------------------------------------
drop policy if exists series_registro_select_propias on public.series_registro;
create policy series_registro_select_propias on public.series_registro
  for select to authenticated
  using (public.puede_ver_detalle_miembro(usuario_id));

drop policy if exists notas_entrenamiento_select_propias on public.notas_entrenamiento;
create policy notas_entrenamiento_select_propias on public.notas_entrenamiento
  for select to authenticated
  using (public.puede_ver_detalle_miembro(user_id));

-- ---------------------------------------------------------------------------
-- 12) RPC: crear grupo (crea grupo + membresía coach en una transacción)
-- ---------------------------------------------------------------------------
create or replace function public.crear_grupo(_nombre text, _tipo text default 'amigos')
returns table (grupo_id uuid, codigo_invitacion text)
language plpgsql security definer
set search_path = public
as $$
declare
  _gid uuid;
  _codigo text;
  _tipo_ok text;
  _nombre_ok text;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;

  _nombre_ok := trim(coalesce(_nombre, ''));
  if char_length(_nombre_ok) < 2 or char_length(_nombre_ok) > 60 then
    raise exception 'El nombre del grupo debe tener entre 2 y 60 caracteres';
  end if;

  _tipo_ok := case when lower(trim(coalesce(_tipo, 'amigos'))) = 'coach' then 'coach' else 'amigos' end;

  if exists (select 1 from public.miembros_grupo m where m.usuario_id = auth.uid()) then
    raise exception 'Ya perteneces a un grupo. Sal del grupo actual para crear otro.';
  end if;

  _codigo := public.generar_codigo_grupo();
  insert into public.grupos (nombre, tipo, codigo_invitacion, creado_por)
  values (_nombre_ok, _tipo_ok, _codigo, auth.uid())
  returning id into _gid;

  -- En "coach" el creador es coach; en "amigos" es un integrante más (par).
  insert into public.miembros_grupo (grupo_id, usuario_id, rol, puede_ver_detalle)
  values (_gid, auth.uid(), case when _tipo_ok = 'coach' then 'coach' else 'miembro' end, true);

  insert into public.perfiles (id, nombre)
  values (
    auth.uid(),
    coalesce(
      (select coalesce(raw_user_meta_data ->> 'display_name', raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name')
       from auth.users where id = auth.uid()),
      'Atleta'
    )
  )
  on conflict (id) do nothing;

  return query select _gid, _codigo;
end;
$$;

revoke all on function public.crear_grupo(text, text) from public;
grant execute on function public.crear_grupo(text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 13) RPC: unirse por código (no expone listado de grupos)
-- ---------------------------------------------------------------------------
create or replace function public.unirse_a_grupo_por_codigo(_codigo text)
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare
  _grupo_id uuid;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;

  if exists (select 1 from public.miembros_grupo m where m.usuario_id = auth.uid()) then
    raise exception 'Ya perteneces a un grupo. Sal del grupo actual para unirte a otro.';
  end if;

  select g.id into _grupo_id
  from public.grupos g
  where upper(trim(g.codigo_invitacion)) = upper(trim(coalesce(_codigo, '')))
  limit 1;

  if _grupo_id is null then
    raise exception 'Código de invitación no válido';
  end if;

  insert into public.miembros_grupo (grupo_id, usuario_id, rol, puede_ver_detalle)
  values (_grupo_id, auth.uid(), 'miembro', false)
  on conflict (grupo_id, usuario_id) do nothing;

  insert into public.perfiles (id, nombre)
  values (
    auth.uid(),
    coalesce(
      (select coalesce(raw_user_meta_data ->> 'display_name', raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name')
       from auth.users where id = auth.uid()),
      'Atleta'
    )
  )
  on conflict (id) do nothing;

  return _grupo_id;
end;
$$;

revoke all on function public.unirse_a_grupo_por_codigo(text) from public;
grant execute on function public.unirse_a_grupo_por_codigo(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 14) RPC: métricas comparativas del grupo (agregado, sin filas crudas)
-- ---------------------------------------------------------------------------
create or replace function public.metricas_grupo(_grupo_id uuid)
returns table (
  usuario_id uuid,
  nombre text,
  avatar_url text,
  rol text,
  puede_ver_detalle boolean,
  estado_hoy text,
  grupo_muscular_hoy text,
  hora_hoy text,
  mensaje_estado text,
  estado_fecha date,
  sesiones_semana int,
  volumen_semana_kg numeric,
  volumen_total_kg numeric,
  ultima_sesion timestamptz
)
language sql stable security definer
set search_path = public
as $$
  with limite_semana as (
    -- inicio de semana (lunes) en hora local aproximada por UTC; coherente con la app
    select (date_trunc('week', now()))::timestamptz as inicio
  )
  select
    m.usuario_id,
    coalesce(nullif(trim(p.nombre), ''), 'Atleta') as nombre,
    p.avatar_url,
    m.rol,
    m.puede_ver_detalle,
    case when m.estado_fecha = current_date then m.estado_hoy else 'pendiente' end as estado_hoy,
    case when m.estado_fecha = current_date then m.grupo_muscular_hoy else null end as grupo_muscular_hoy,
    case when m.estado_fecha = current_date then m.hora_hoy else null end as hora_hoy,
    case when m.estado_fecha = current_date then m.mensaje_estado else null end as mensaje_estado,
    m.estado_fecha,
    count(distinct (s.creado_en at time zone 'utc')::date) filter (
      where s.creado_en >= (select inicio from limite_semana)
    )::int as sesiones_semana,
    coalesce(sum(s.peso_kg * s.repeticiones) filter (
      where s.creado_en >= (select inicio from limite_semana)
    ), 0)::numeric as volumen_semana_kg,
    coalesce(sum(s.peso_kg * s.repeticiones), 0)::numeric as volumen_total_kg,
    max(s.creado_en) as ultima_sesion
  from public.miembros_grupo m
  left join public.perfiles p on p.id = m.usuario_id
  left join public.series_registro s on s.usuario_id = m.usuario_id
  where m.grupo_id = _grupo_id
    and public.es_miembro_grupo(_grupo_id)
  group by
    m.usuario_id, p.nombre, p.avatar_url, m.rol, m.puede_ver_detalle,
    m.estado_hoy, m.grupo_muscular_hoy, m.hora_hoy, m.mensaje_estado, m.estado_fecha
  order by volumen_semana_kg desc, ultima_sesion desc nulls last, nombre asc;
$$;

revoke all on function public.metricas_grupo(uuid) from public;
grant execute on function public.metricas_grupo(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 15) Trigger: perfil automático al registrarse
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.perfiles (id, nombre, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      'Atleta'
    ),
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), '')
  )
  on conflict (id) do update
    set nombre = coalesce(excluded.nombre, public.perfiles.nombre),
        avatar_url = coalesce(excluded.avatar_url, public.perfiles.avatar_url),
        actualizado_en = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute procedure public.handle_new_user_profile();

-- ---------------------------------------------------------------------------
-- 16) Permisos de tabla
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on public.perfiles to authenticated;
grant select, insert, update, delete on public.grupos to authenticated;
grant select, insert, update, delete on public.miembros_grupo to authenticated;
grant select, insert, update, delete on public.indicaciones_coach to authenticated;

notify pgrst, 'reload schema';

commit;
