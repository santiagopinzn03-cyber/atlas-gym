import { supabase } from '../supabaseClient'

function getClient() {
  if (!supabase) throw new Error('Supabase no está configurado.')
  return supabase
}

function toMember(row) {
  return {
    userId: row.usuario_id,
    name: row.nombre || 'Atleta',
    avatarUrl: row.avatar_url || null,
    role: row.rol,
    canViewDetail: Boolean(row.puede_ver_detalle),
    statusToday: row.estado_hoy || 'pendiente',
    muscleToday: row.grupo_muscular_hoy || '',
    timeToday: row.hora_hoy || '',
    statusNote: row.mensaje_estado || '',
    statusDate: row.estado_fecha,
    weekSessions: Number(row.sesiones_semana || 0),
    weekVolumeKg: Number(row.volumen_semana_kg || 0),
    totalVolumeKg: Number(row.volumen_total_kg || 0),
    lastSessionAt: row.ultima_sesion || null,
  }
}

function toComponentSet(record) {
  return {
    id: record.id,
    exercise_id: record.ejercicio_id,
    exercise_name: record.nombre_ejercicio,
    muscle_group: record.grupo_muscular,
    weight_kg: Number(record.peso_kg),
    reps: Number(record.repeticiones),
    created_at: record.creado_en,
  }
}

function toExerciseNote(record) {
  return {
    id: record.id,
    userId: record.user_id,
    exerciseId: record.ejercicio_id,
    exerciseName: record.nombre_ejercicio,
    content: record.content,
    createdAt: record.creado_en,
  }
}

export async function ensureProfile(user) {
  const client = getClient()
  const name =
    user?.user_metadata?.display_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    (user?.email ? user.email.split('@')[0] : 'Atleta')
  const avatar = user?.user_metadata?.avatar_url || null
  const { error } = await client
    .from('perfiles')
    .upsert({ id: user.id, nombre: name, avatar_url: avatar, actualizado_en: new Date().toISOString() }, { onConflict: 'id' })
  if (error) throw error
}

export async function fetchMyGroup(userId) {
  const client = getClient()
  const { data, error } = await client
    .from('miembros_grupo')
    .select('grupo_id, rol, puede_ver_detalle, estado_hoy, grupo_muscular_hoy, hora_hoy, mensaje_estado, estado_fecha, grupos(id, nombre, tipo, codigo_invitacion, creado_por)')
    .eq('usuario_id', userId)
    .maybeSingle()

  if (error) throw error
  if (!data || !data.grupos) return null

  const g = data.grupos
  return {
    id: g.id,
    name: g.nombre,
    type: g.tipo,
    inviteCode: g.codigo_invitacion,
    createdBy: g.creado_por,
    myRole: data.rol,
    myCanViewDetail: Boolean(data.puede_ver_detalle),
    myStatus: {
      statusToday: data.estado_hoy || 'pendiente',
      muscleToday: data.grupo_muscular_hoy || '',
      timeToday: data.hora_hoy || '',
      statusNote: data.mensaje_estado || '',
      statusDate: data.estado_fecha,
    },
  }
}

export async function createGroup({ name, type }) {
  const client = getClient()
  const { data, error } = await client.rpc('crear_grupo', { _nombre: name, _tipo: type })
  if (error) throw error
  const row = Array.isArray(data) ? data[0] : data
  return { groupId: row.grupo_id, inviteCode: row.codigo_invitacion }
}

export async function joinGroupByCode(code) {
  const client = getClient()
  const { data, error } = await client.rpc('unirse_a_grupo_por_codigo', { _codigo: code })
  if (error) throw error
  return data
}

export async function leaveGroup(groupId, userId) {
  const client = getClient()
  const { error } = await client
    .from('miembros_grupo')
    .delete()
    .eq('grupo_id', groupId)
    .eq('usuario_id', userId)
  if (error) throw error
}

export async function fetchGroupMetrics(groupId) {
  const client = getClient()
  const { data, error } = await client.rpc('metricas_grupo', { _grupo_id: groupId })
  if (error) throw error
  return (data ?? []).map(toMember)
}

export async function updateMyCoordination(groupId, userId, payload) {
  const client = getClient()
  const { error } = await client
    .from('miembros_grupo')
    .update({
      estado_hoy: payload.statusToday,
      grupo_muscular_hoy: payload.muscleToday || null,
      hora_hoy: payload.timeToday || null,
      mensaje_estado: payload.statusNote || null,
      estado_fecha: new Date().toISOString().slice(0, 10),
      actualizado_en: new Date().toISOString(),
    })
    .eq('grupo_id', groupId)
    .eq('usuario_id', userId)
  if (error) throw error
}

export async function fetchCoachNote(groupId, memberId) {
  const client = getClient()
  const { data, error } = await client
    .from('indicaciones_coach')
    .select('id, coach_id, miembro_id, contenido, actualizado_en')
    .eq('grupo_id', groupId)
    .eq('miembro_id', memberId)
    .maybeSingle()
  if (error) throw error
  return data
    ? { id: data.id, coachId: data.coach_id, memberId: data.miembro_id, content: data.contenido, updatedAt: data.actualizado_en }
    : null
}

export async function upsertCoachNote(groupId, coachId, memberId, content) {
  const client = getClient()
  const { data, error } = await client
    .from('indicaciones_coach')
    .upsert(
      {
        grupo_id: groupId,
        coach_id: coachId,
        miembro_id: memberId,
        contenido: content.trim(),
        actualizado_en: new Date().toISOString(),
      },
      { onConflict: 'grupo_id,miembro_id' },
    )
    .select('id, coach_id, miembro_id, contenido, actualizado_en')
    .single()
  if (error) throw error
  return { id: data.id, coachId: data.coach_id, memberId: data.miembro_id, content: data.contenido, updatedAt: data.actualizado_en }
}

export async function setMemberCanViewDetail(groupId, memberId, canViewDetail) {
  const client = getClient()
  const { error } = await client
    .from('miembros_grupo')
    .update({ puede_ver_detalle: canViewDetail, actualizado_en: new Date().toISOString() })
    .eq('grupo_id', groupId)
    .eq('usuario_id', memberId)
  if (error) throw error
}

export async function fetchMemberHistory(userId) {
  const client = getClient()
  const { data, error } = await client
    .from('series_registro')
    .select('id, usuario_id, ejercicio_id, nombre_ejercicio, grupo_muscular, peso_kg, repeticiones, creado_en')
    .eq('usuario_id', userId)
    .order('creado_en', { ascending: false })
    .limit(400)
  if (error) throw error
  return (data ?? []).map(toComponentSet)
}

export async function fetchMemberNotes(userId) {
  const client = getClient()
  const { data, error } = await client
    .from('notas_entrenamiento')
    .select('id, user_id, ejercicio_id, nombre_ejercicio, content, creado_en')
    .eq('user_id', userId)
    .order('creado_en', { ascending: false })
    .limit(200)
  if (error) throw error
  return (data ?? []).map(toExerciseNote)
}
