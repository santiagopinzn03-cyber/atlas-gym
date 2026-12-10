from pathlib import Path
p = Path('supabase/migration_groups.sql')
s = p.read_text(encoding='utf-8')
old = """-- 9) RLS: miembros_grupo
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
  using (auth.uid() = usuario_id or public.es_coach_grupo(grupo_id));"""
new = """-- 9) RLS: miembros_grupo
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
  for each row execute procedure public.proteger_cambios_miembro_grupo();"""
if old not in s:
    print('NOT FOUND')
    raise SystemExit(1)
p.write_text(s.replace(old, new), encoding='utf-8')
print('ok')
