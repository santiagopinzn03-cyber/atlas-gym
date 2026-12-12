import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Copy,
  LoaderCircle,
  LogOut,
  RefreshCw,
  Shield,
} from 'lucide-react'
import {
  buildShareReport,
  formatFullDate,
  formatKg,
  formatRelativeDate,
  formatShortDate,
  formatWeight,
  groupSetsByDay,
  groupSetsByExercise,
} from '../lib/atlasData'
import {
  createGroup,
  ensureProfile,
  fetchCoachNote,
  fetchGroupMetrics,
  fetchMemberHistory,
  fetchMemberNotes,
  fetchMyGroup,
  joinGroupByCode,
  leaveGroup,
  setMemberCanViewDetail,
  updateMyCoordination,
  upsertCoachNote,
} from '../lib/groupStore'

const STATUS_OPTIONS = [
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'disponible', label: 'Disponible' },
  { value: 'entrenando_hoy', label: 'Entreno hoy' },
  { value: 'no_hoy', label: 'Hoy no' },
]

function statusLabel(value) {
  return STATUS_OPTIONS.find((o) => o.value === value)?.label ?? 'Pendiente'
}

function statusDot(value) {
  if (value === 'entrenando_hoy') return 'bg-[#b8d96a]'
  if (value === 'disponible') return 'bg-[#d9c07a]'
  if (value === 'no_hoy') return 'bg-[#7a7672]'
  return 'bg-[#4a4846]'
}

function RoleBadge({ role, groupType }) {
  const isCoachRole = role === 'coach' && groupType === 'coach'
  if (!isCoachRole) return <span className="text-[11px] text-[#7a7672]">Integrante</span>
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-[#b8d96a]/25 bg-[#1f2418] px-2 py-0.5 text-[10px] font-medium tracking-[0.02em] text-[#c9dba3]">
      <Shield className="h-3 w-3" aria-hidden="true" />
      Coach
    </span>
  )
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[12px] font-medium text-[#b8b4b0]">{label}</span>
      {children}
    </label>
  )
}

const inputClass =
  'w-full rounded-lg border border-[#f5f3ef]/12 bg-[#141312] px-3 py-2.5 text-[13px] text-[#f5f3ef] outline-none transition-colors placeholder:text-[#6a6662] focus:border-[#b8d96a]/60'

function CopyButton({ text, label = 'Copiar código' }) {
  const [copied, setCopied] = useState(false)
  async function onCopy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // ignore
    }
  }
  return (
    <button
      type="button"
      onClick={onCopy}
      className="inline-flex items-center gap-2 rounded-lg border border-[#f5f3ef]/12 bg-transparent px-3 py-2 text-[12px] font-medium text-[#d6d2cd] transition-colors hover:bg-[#242220]"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-[#b8d96a]" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
      {copied ? 'Copiado' : label}
    </button>
  )
}

function EmptyState({ onCreated }) {
  const [mode, setMode] = useState('create')
  const [name, setName] = useState('')
  const [type, setType] = useState('amigos')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleCreate(e) {
    e.preventDefault()
    setError('')
    if (!name.trim()) {
      setError('Escribe un nombre para el grupo.')
      return
    }
    setBusy(true)
    try {
      await createGroup({ name: name.trim(), type })
      await onCreated()
    } catch (err) {
      setError(err.message || 'No se pudo crear el grupo.')
    } finally {
      setBusy(false)
    }
  }

  async function handleJoin(e) {
    e.preventDefault()
    setError('')
    if (!code.trim()) {
      setError('Escribe el código de invitación.')
      return
    }
    setBusy(true)
    try {
      await joinGroupByCode(code.trim())
      await onCreated()
    } catch (err) {
      setError(err.message || 'No se pudo unir al grupo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-[12px] font-medium tracking-[0.14em] text-[#8a8682] uppercase">Grupo</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#f5f3ef] sm:text-4xl">Entrena en equipo</h1>
        <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-[#9a9692]">
          Crea un grupo con amigos o con un coach para coordinar sesiones y comparar el avance. Tú controlas tu cuenta; el detalle se comparte según el tipo de grupo.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="panel rounded-2xl p-6">
          <div className="flex gap-2">
            <button type="button" onClick={() => { setMode('create'); setError('') }} className={`rounded-lg px-3 py-2 text-[12px] font-medium transition-colors ${mode === 'create' ? 'bg-[#2a2826] text-[#f5f3ef]' : 'text-[#8a8682] hover:text-[#d6d2cd]'}`}>Crear grupo</button>
            <button type="button" onClick={() => { setMode('join'); setError('') }} className={`rounded-lg px-3 py-2 text-[12px] font-medium transition-colors ${mode === 'join' ? 'bg-[#2a2826] text-[#f5f3ef]' : 'text-[#8a8682] hover:text-[#d6d2cd]'}`}>Unirme con código</button>
          </div>

          {mode === 'create' ? (
            <form onSubmit={handleCreate} className="mt-6 space-y-4">
              <Field label="Nombre del grupo">
                <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Mañanas, Equipo de fuerza" maxLength={60} />
              </Field>
              <Field label="Tipo">
                <div className="grid grid-cols-2 gap-2">
                  {[{ v: 'amigos', t: 'Amigos', d: 'Todos ven el detalle del avance.' }, { v: 'coach', t: 'Con coach', d: 'El coach y autorizados ven el detalle.' }].map((opt) => (
                    <button key={opt.v} type="button" onClick={() => setType(opt.v)} className={`rounded-xl border p-3 text-left transition-colors ${type === opt.v ? 'border-[#b8d96a]/35 bg-[#1f2418]' : 'border-[#f5f3ef]/10 bg-[#181716] hover:border-[#f5f3ef]/18'}`}>
                      <span className="block text-[13px] font-medium text-[#f5f3ef]">{opt.t}</span>
                      <span className="mt-1 block text-[11px] leading-relaxed text-[#7a7672]">{opt.d}</span>
                    </button>
                  ))}
                </div>
              </Field>
              {error && <p className="rounded-lg border border-[#d97a6a]/25 bg-[#2a1d1b] px-3 py-2 text-[12px] text-[#e8b8ae]">{error}</p>}
              <button type="submit" disabled={busy} className="w-full rounded-lg bg-[#e6e2dd] px-4 py-3 text-[13px] font-semibold text-[#141312] transition-colors hover:bg-[#f5f3ef] disabled:opacity-60">
                {busy ? 'Creando...' : 'Crear grupo'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleJoin} className="mt-6 space-y-4">
              <Field label="Código de invitación">
                <input className={inputClass + ' uppercase tracking-[0.12em]'} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="EJ. A1B2C3D4" maxLength={12} />
              </Field>
              <p className="text-[12px] leading-relaxed text-[#7a7672]">Pide el código a la persona que creó el grupo.</p>
              {error && <p className="rounded-lg border border-[#d97a6a]/25 bg-[#2a1d1b] px-3 py-2 text-[12px] text-[#e8b8ae]">{error}</p>}
              <button type="submit" disabled={busy} className="w-full rounded-lg bg-[#e6e2dd] px-4 py-3 text-[13px] font-semibold text-[#141312] transition-colors hover:bg-[#f5f3ef] disabled:opacity-60">
                {busy ? 'Uniendo...' : 'Unirme al grupo'}
              </button>
            </form>
          )}
        </section>

        <section className="panel rounded-2xl p-6">
          <p className="text-[12px] font-medium tracking-[0.06em] text-[#8a8682] uppercase">Cómo funciona</p>
          <ul className="mt-4 space-y-4">
            {[
              ['Comparen el avance', 'Sesiones de la semana, volumen y último entrenamiento, con números claros.'],
              ['Coordinen el día', 'Marca si entrenas hoy y el grupo muscular para coincidir.'],
              ['Seguimiento con contexto', 'En grupos de amigos el detalle es visible para todos; con coach, solo para coach y autorizados.'],
            ].map(([t, d]) => (
              <li key={t} className="flex gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#b8d96a]" aria-hidden="true" />
                <div>
                  <p className="text-[13px] font-medium text-[#e6e2dd]">{t}</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-[#7a7672]">{d}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-6 rounded-xl border border-[#f5f3ef]/8 bg-[#181716] p-4 text-[12px] leading-relaxed text-[#8a8682]">
            Nota de privacidad: tus series y notas solo se comparten dentro del grupo según el rol y el tipo de grupo. Puedes salir cuando quieras.
          </p>
        </section>
      </div>
    </div>
  )
}

function MemberDetail({ group, me, member, onClose, onRefresh }) {
  const [loading, setLoading] = useState(true)
  const [sets, setSets] = useState([])
  const [notes, setNotes] = useState([])
  const [coachNote, setCoachNote] = useState(null)
  const [coachDraft, setCoachDraft] = useState('')
  const [savingNote, setSavingNote] = useState(false)
  const [savingPerm, setSavingPerm] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  const isMe = me.id === member.userId
  const canSeeDetail = isMe || group.type === 'amigos' || group.myRole === 'coach' || group.myCanViewDetail
  const canWriteCoachNote = group.type === 'coach' && group.myRole === 'coach'
  const canManagePermission = group.myRole === 'coach' && group.type === 'coach' && !isMe && member.role !== 'coach'

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setSets([])
    setNotes([])
    setCoachNote(null)

    async function load() {
      try {
        const promises = []
        if (canSeeDetail) {
          promises.push(fetchMemberHistory(member.userId))
          promises.push(fetchMemberNotes(member.userId))
        } else {
          promises.push(Promise.resolve([]))
          promises.push(Promise.resolve([]))
        }
        promises.push(fetchCoachNote(group.id, member.userId))
        const [s, n, cn] = await Promise.all(promises)
        if (!active) return
        setSets(s)
        setNotes(n)
        setCoachNote(cn)
        setCoachDraft(cn?.content ?? '')
      } catch (err) {
        if (active) setError(err.message || 'No se pudo cargar el detalle.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [group.id, group.type, group.myRole, group.myCanViewDetail, member.userId, canSeeDetail])

  const days = useMemo(() => groupSetsByDay(sets).slice(0, 8), [sets])
  const recent = days.slice(0, 4)

  async function handleSaveCoachNote() {
    if (!coachDraft.trim()) return
    setSavingNote(true)
    setError('')
    try {
      const saved = await upsertCoachNote(group.id, me.id, member.userId, coachDraft)
      setCoachNote(saved)
      setToast('Indicación guardada')
      window.setTimeout(() => setToast(''), 2200)
    } catch (err) {
      setError(err.message || 'No se pudo guardar la indicación.')
    } finally {
      setSavingNote(false)
    }
  }

  async function handleTogglePermission() {
    setSavingPerm(true)
    setError('')
    try {
      await setMemberCanViewDetail(group.id, member.userId, !member.canViewDetail)
      await onRefresh()
      setToast(!member.canViewDetail ? 'Acceso de detalle activado' : 'Acceso de detalle retirado')
      window.setTimeout(() => setToast(''), 2200)
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el permiso.')
    } finally {
      setSavingPerm(false)
    }
  }

  async function handleCopySummary() {
    const report = buildShareReport({
      name: member.name,
      periodLabel: 'Últimas sesiones',
      sets: sets.slice(0, 200),
    })
    try {
      await navigator.clipboard.writeText(report)
      setToast('Resumen copiado')
      window.setTimeout(() => setToast(''), 2200)
    } catch {
      setError('No se pudo copiar el resumen.')
    }
  }

  return (
    <section className="panel-strong rounded-2xl p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <button type="button" onClick={onClose} className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#8a8682] transition-colors hover:text-[#e6e2dd]">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Volver al grupo
          </button>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-semibold text-[#f5f3ef]">{member.name}</h2>
            <RoleBadge role={member.role} groupType={group.type} />
            {isMe && <span className="text-[11px] text-[#7a7672]">(tú)</span>}
          </div>
          <p className="mt-1 text-[12px] text-[#7a7672]">
            {canSeeDetail ? 'Detalle de entrenamiento visible para ti en este grupo.' : 'El detalle de entrenamiento está limitado por la configuración del grupo.'}
          </p>
        </div>
        {canSeeDetail && (
          <button type="button" onClick={handleCopySummary} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#f5f3ef]/12 bg-transparent px-3 py-2 text-[12px] font-medium text-[#d6d2cd] transition-colors hover:bg-[#242220]">
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copiar resumen
          </button>
        )}
      </div>

      {error && <p className="mt-4 rounded-lg border border-[#d97a6a]/25 bg-[#2a1d1b] px-3 py-2 text-[12px] text-[#e8b8ae]">{error}</p>}
      {toast && <p className="mt-4 rounded-lg border border-[#b8d96a]/20 bg-[#1f2418] px-3 py-2 text-[12px] text-[#d6e2bc]">{toast}</p>}

      <div className="mt-5 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-[#f5f3ef]/8 bg-[#181716] p-4">
          <p className="text-[11px] text-[#7a7672]">Sesiones semana</p>
          <p className="mt-2 font-display text-xl font-semibold text-[#f5f3ef] num">{member.weekSessions}</p>
        </div>
        <div className="rounded-xl border border-[#f5f3ef]/8 bg-[#181716] p-4">
          <p className="text-[11px] text-[#7a7672]">Volumen semana</p>
          <p className="mt-2 font-display text-xl font-semibold text-[#f5f3ef] num">{formatKg(member.weekVolumeKg)} <span className="text-[12px] font-medium text-[#7a7672]">kg</span></p>
        </div>
        <div className="rounded-xl border border-[#f5f3ef]/8 bg-[#181716] p-4">
          <p className="text-[11px] text-[#7a7672]">Último entreno</p>
          <p className="mt-2 text-[13px] font-medium text-[#e6e2dd]">{member.lastSessionAt ? formatRelativeDate(member.lastSessionAt) : 'Sin registros'}</p>
        </div>
      </div>

      {canManagePermission && (
        <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-[#f5f3ef]/8 bg-[#181716] px-4 py-3">
          <div>
            <p className="text-[13px] font-medium text-[#e6e2dd]">Acceso al detalle</p>
            <p className="mt-0.5 text-[12px] text-[#7a7672]">Permite a este miembro ver el detalle de entrenamientos del grupo (modo coach).</p>
          </div>
          <button type="button" onClick={handleTogglePermission} disabled={savingPerm} className={`rounded-lg border px-3 py-2 text-[12px] font-medium transition-colors ${member.canViewDetail ? 'border-[#b8d96a]/30 bg-[#1f2418] text-[#d6e2bc]' : 'border-[#f5f3ef]/12 text-[#d6d2cd] hover:bg-[#242220]'} disabled:opacity-60`}>
            {savingPerm ? 'Guardando...' : member.canViewDetail ? 'Autorizado' : 'Autorizar'}
          </button>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p className="text-[12px] font-medium tracking-[0.06em] text-[#8a8682] uppercase">Últimas sesiones</p>
          {loading ? (
            <div className="mt-4 flex items-center gap-2 text-[13px] text-[#8a8682]"><LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> Cargando detalle</div>
          ) : !canSeeDetail ? (
            <p className="mt-4 rounded-xl border border-[#f5f3ef]/8 bg-[#181716] p-4 text-[13px] leading-relaxed text-[#7a7672]">
              No tienes acceso al detalle de este miembro. {group.type === 'coach' ? 'El coach puede autorizarte si hace falta.' : ''}
            </p>
          ) : recent.length === 0 ? (
            <p className="mt-4 text-[13px] text-[#7a7672]">Sin sesiones registradas.</p>
          ) : (
            <div className="mt-4 space-y-4">
              {recent.map((day) => {
                const exercises = groupSetsByExercise(day.sets)
                return (
                  <div key={day.key} className="rounded-xl border border-[#f5f3ef]/8 bg-[#181716] p-4">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-[13px] font-medium text-[#e6e2dd]">{formatFullDate(day.date)}</p>
                      <p className="text-[12px] text-[#8a8682] num">{formatKg(day.volume)} kg</p>
                    </div>
                    <div className="mt-3 space-y-2">
                      {exercises.map((ex) => (
                        <div key={ex.id} className="flex items-start justify-between gap-3 text-[12px]">
                          <div className="min-w-0">
                            <p className="truncate text-[#d6d2cd]">{ex.name}</p>
                            <p className="mt-0.5 text-[#7a7672] num">
                              {ex.sets.map((s) => `${formatWeight(s.weight_kg)}×${s.reps}`).join(' · ')}
                            </p>
                          </div>
                          <span className="shrink-0 text-[#8a8682] num">{ex.sets.length} s</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {canSeeDetail && notes.length > 0 && (
            <div className="mt-6">
              <p className="text-[12px] font-medium tracking-[0.06em] text-[#8a8682] uppercase">Notas recientes</p>
              <div className="mt-3 space-y-2">
                {notes.slice(0, 4).map((note) => (
                  <div key={note.id} className="rounded-xl border border-[#f5f3ef]/8 bg-[#181716] p-3">
                    <p className="text-[11px] text-[#7a7672]">{note.exerciseName || 'Ejercicio'} · {formatShortDate(new Date(note.createdAt))}</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-[#b8b4b0]">{note.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {group.type === 'coach' && (
        <div>
          <p className="text-[12px] font-medium tracking-[0.06em] text-[#8a8682] uppercase">Indicación del coach</p>
          <div className="mt-4 rounded-xl border border-[#f5f3ef]/8 bg-[#181716] p-4">
            {loading ? (
              <p className="text-[13px] text-[#7a7672]">Cargando...</p>
            ) : canWriteCoachNote ? (
              <>
                <p className="text-[12px] leading-relaxed text-[#7a7672]">Nota breve para la próxima sesión (visible para el miembro y el coach).</p>
                <textarea
                  className={inputClass + ' mt-3 min-h-[110px] resize-y'}
                  value={coachDraft}
                  onChange={(e) => setCoachDraft(e.target.value)}
                  maxLength={500}
                  placeholder="Ej. Prioriza técnica en sentadilla, sube 2.5 kg solo si las 8 reps salen sólidas."
                />
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-[#6f6b67] num">{coachDraft.trim().length}/500</span>
                  <button type="button" onClick={handleSaveCoachNote} disabled={savingNote || !coachDraft.trim()} className="rounded-lg bg-[#e6e2dd] px-3 py-2 text-[12px] font-semibold text-[#141312] transition-colors hover:bg-[#f5f3ef] disabled:opacity-60">
                    {savingNote ? 'Guardando...' : 'Guardar indicación'}
                  </button>
                </div>
              </>
            ) : coachNote?.content ? (
              <>
                <p className="text-[13px] leading-relaxed text-[#d6d2cd]">{coachNote.content}</p>
                <p className="mt-3 text-[11px] text-[#6f6b67]">Actualizada {formatRelativeDate(coachNote.updatedAt)}</p>
              </>
            ) : (
              <p className="text-[13px] text-[#7a7672]">No hay indicaciones por ahora.</p>
            )}
          </div>
        </div>
        )}
      </div>
    </section>
  )
}

export default function GroupView({ user, userId }) {
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [group, setGroup] = useState(null)
  const [members, setMembers] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  const [coordStatus, setCoordStatus] = useState('pendiente')
  const [coordMuscle, setCoordMuscle] = useState('')
  const [coordTime, setCoordTime] = useState('')
  const [coordNote, setCoordNote] = useState('')
  const [savingCoord, setSavingCoord] = useState(false)
  const [leaving, setLeaving] = useState(false)

  const me = useMemo(() => ({ id: userId, name: user?.user_metadata?.display_name || user?.user_metadata?.full_name || user?.user_metadata?.name || 'Tú' }), [user, userId])

  async function load({ silent = false } = {}) {
    if (!silent) setLoading(true)
    else setRefreshing(true)
    setError('')
    try {
      await ensureProfile(user)
      const g = await fetchMyGroup(userId)
      setGroup(g)
      if (g) {
        setCoordStatus(g.myStatus.statusToday || 'pendiente')
        setCoordMuscle(g.myStatus.muscleToday || '')
        setCoordTime(g.myStatus.timeToday || '')
        setCoordNote(g.myStatus.statusNote || '')
        const m = await fetchGroupMetrics(g.id)
        setMembers(m)
      } else {
        setMembers([])
        setSelectedId(null)
      }
    } catch (err) {
      setError(err.message || 'No se pudo cargar el grupo.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => { load() }, [userId]) // eslint-disable-line react-hooks/exhaustive-deps

  const selectedMember = useMemo(() => members.find((m) => m.userId === selectedId) ?? null, [members, selectedId])

  async function handleSaveCoordination() {
    if (!group) return
    setSavingCoord(true)
    setError('')
    try {
      await updateMyCoordination(group.id, userId, {
        statusToday: coordStatus,
        muscleToday: coordMuscle,
        timeToday: coordTime,
        statusNote: coordNote,
      })
      setToast('Coordinación actualizada')
      window.setTimeout(() => setToast(''), 2000)
      await load({ silent: true })
    } catch (err) {
      setError(err.message || 'No se pudo guardar tu estado.')
    } finally {
      setSavingCoord(false)
    }
  }

  async function handleLeave() {
    if (!group) return
    const ok = window.confirm('¿Salir de este grupo? Podrás volver a unirte con el código.')
    if (!ok) return
    setLeaving(true)
    setError('')
    try {
      await leaveGroup(group.id, userId)
      setGroup(null)
      setMembers([])
      setSelectedId(null)
    } catch (err) {
      setError(err.message || 'No se pudo salir del grupo.')
    } finally {
      setLeaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-16 text-[14px] text-[#8a8682]">
        <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
        Cargando grupo
      </div>
    )
  }

  if (!group) {
    return <EmptyState onCreated={() => load()} />
  }

  if (selectedMember) {
    return (
      <MemberDetail
        group={group}
        me={me}
        member={selectedMember}
        onClose={() => setSelectedId(null)}
        onRefresh={() => load({ silent: true })}
      />
    )
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[12px] font-medium tracking-[0.14em] text-[#8a8682] uppercase">Grupo</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#f5f3ef] sm:text-4xl">{group.name}</h1>
            <span className="rounded-md border border-[#f5f3ef]/10 bg-[#181716] px-2 py-1 text-[11px] text-[#a8a4a0]">
              {group.type === 'coach' ? 'Con coach' : 'Amigos'}
            </span>
            <RoleBadge role={group.myRole} groupType={group.type} />
          </div>
          <p className="mt-2 text-[14px] text-[#9a9692]">
            {group.type === 'coach'
              ? 'El coach y los miembros autorizados pueden ver el detalle de entrenamientos.'
              : 'Todos los integrantes pueden ver el detalle del avance del grupo.'}
          </p>
          <p className="mt-1.5 text-[11px] text-[#6f6b67]">Grupo activo. Para cambiar de grupo, sal de este y crea o únete a otro.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CopyButton text={group.inviteCode} label={`Código: ${group.inviteCode}`} />
          <button type="button" onClick={() => load({ silent: true })} className="inline-flex items-center gap-2 rounded-lg border border-[#f5f3ef]/12 bg-transparent px-3 py-2 text-[12px] font-medium text-[#d6d2cd] transition-colors hover:bg-[#242220]">
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            Actualizar
          </button>
          <button type="button" onClick={handleLeave} disabled={leaving} className="inline-flex items-center gap-2 rounded-lg border border-[#f5f3ef]/10 bg-transparent px-3 py-2 text-[12px] font-medium text-[#8a8682] transition-colors hover:text-[#e6e2dd] disabled:opacity-60">
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {leaving ? 'Saliendo...' : 'Salir'}
          </button>
        </div>
      </header>

      {error && <p className="rounded-lg border border-[#d97a6a]/25 bg-[#2a1d1b] px-3 py-2 text-[12px] text-[#e8b8ae]">{error}</p>}
      {toast && <p className="rounded-lg border border-[#b8d96a]/20 bg-[#1f2418] px-3 py-2 text-[12px] text-[#d6e2bc]">{toast}</p>}

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="panel rounded-2xl p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#f5f3ef]">Avance del grupo</h2>
              <p className="mt-1 text-[12px] text-[#7a7672]">Semana actual y último registro. Selecciona un integrante para ver detalle.</p>
            </div>
            <span className="text-[12px] text-[#7a7672] num">{members.length} integrantes</span>
          </div>

          <div className="mt-4 -mx-4 overflow-x-auto overscroll-x-contain px-4 [webkit-overflow-scrolling:touch] sm:-mx-6 sm:px-6">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-b border-[#f5f3ef]/8 text-[11px] tracking-[0.04em] text-[#7a7672] uppercase">
                  <th className="pb-3 pr-3 font-medium">Integrante</th>
                  <th className="pb-3 pr-3 font-medium">Estado</th>
                  <th className="pb-3 pr-3 font-medium text-right">Sesiones</th>
                  <th className="pb-3 pr-3 font-medium text-right">Volumen semana</th>
                  <th className="pb-3 pr-3 font-medium">Último</th>
                  <th className="pb-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => {
                  const isMe = m.userId === userId
                  return (
                    <tr key={m.userId} className="border-b border-[#f5f3ef]/6 last:border-0">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-medium text-[#e6e2dd]">{m.name}{isMe ? ' (tú)' : ''}</span>
                          <RoleBadge role={m.role} groupType={group.type} />
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2 text-[12px] text-[#b8b4b0]">
                          <span className={`h-1.5 w-1.5 rounded-full ${statusDot(m.statusToday)}`} aria-hidden="true" />
                          <span>{statusLabel(m.statusToday)}</span>
                        </div>
                        {(m.muscleToday || m.timeToday) && (
                          <p className="mt-1 text-[11px] text-[#6f6b67]">{[m.muscleToday, m.timeToday].filter(Boolean).join(' · ')}</p>
                        )}
                      </td>
                      <td className="py-3 pr-3 text-right text-[13px] text-[#d6d2cd] num">{m.weekSessions}</td>
                      <td className="py-3 pr-3 text-right text-[13px] text-[#d6d2cd] num">{formatKg(m.weekVolumeKg)} <span className="text-[#7a7672]">kg</span></td>
                      <td className="py-3 pr-3 text-[12px] text-[#8a8682]">{m.lastSessionAt ? formatRelativeDate(m.lastSessionAt) : '—'}</td>
                      <td className="py-3 text-right">
                        <button type="button" onClick={() => setSelectedId(m.userId)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[12px] font-medium text-[#b8b4b0] transition-colors hover:bg-[#242220] hover:text-[#f5f3ef]">
                          Ver
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel rounded-2xl p-5 sm:p-6">
          <h2 className="text-[15px] font-semibold text-[#f5f3ef]">Mi coordinación</h2>
          <p className="mt-1 text-[12px] leading-relaxed text-[#7a7672]">Comparte si vas a entrenar hoy para cuadrar con el grupo.</p>

          <div className="mt-5 space-y-4">
            <Field label="Estado de hoy">
              <div className="grid grid-cols-2 gap-2">
                {STATUS_OPTIONS.map((opt) => (
                  <button key={opt.value} type="button" onClick={() => setCoordStatus(opt.value)} className={`rounded-lg border px-3 py-2 text-[12px] font-medium transition-colors ${coordStatus === opt.value ? 'border-[#b8d96a]/35 bg-[#1f2418] text-[#f5f3ef]' : 'border-[#f5f3ef]/10 bg-[#181716] text-[#9a9692] hover:border-[#f5f3ef]/18'}`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Grupo muscular / plan">
                <input className={inputClass} value={coordMuscle} onChange={(e) => setCoordMuscle(e.target.value)} placeholder="Ej. Pierna, Upper" maxLength={40} />
              </Field>
              <Field label="Hora (opcional)">
                <input className={inputClass} value={coordTime} onChange={(e) => setCoordTime(e.target.value)} placeholder="Ej. 6:30 p. m." maxLength={20} />
              </Field>
            </div>
            <Field label="Nota corta (opcional)">
              <input className={inputClass} value={coordNote} onChange={(e) => setCoordNote(e.target.value)} placeholder="Ej. Llego 10 min tarde" maxLength={120} />
            </Field>
            <button type="button" onClick={handleSaveCoordination} disabled={savingCoord} className="w-full rounded-lg bg-[#e6e2dd] px-4 py-3 text-[13px] font-semibold text-[#141312] transition-colors hover:bg-[#f5f3ef] disabled:opacity-60">
              {savingCoord ? 'Guardando...' : 'Guardar mi estado'}
            </button>
          </div>

          <div className="mt-6 border-t border-[#f5f3ef]/8 pt-5">
            <p className="text-[12px] font-medium tracking-[0.06em] text-[#8a8682] uppercase">Quién entrena hoy</p>
            <ul className="mt-3 space-y-2">
              {members.map((m) => (
                <li key={m.userId} className="flex items-center justify-between gap-3 text-[12px]">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusDot(m.statusToday)}`} aria-hidden="true" />
                    <span className="truncate text-[#d6d2cd]">{m.name}</span>
                  </div>
                  <span className="shrink-0 text-[#7a7672]">
                    {statusLabel(m.statusToday)}{m.muscleToday ? ` · ${m.muscleToday}` : ''}{m.timeToday ? ` · ${m.timeToday}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  )
}
