const fs = require('fs');
const s = `import { useEffect, useMemo, useState } from 'react'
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

function RoleBadge({ role }) {
  if (role !== 'coach') return <span className="text-[11px] text-[#7a7672]">Miembro</span>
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
    if (!name.trim()) { setError('Escribe un nombre para el grupo.'); return }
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
    if (!code.trim()) { setError('Escribe el código de invitación.'); return }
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
            <button type="button" onClick={() => { setMode('create'); setError('') }} className={\`rounded-lg px-3 py-2 text-[12px] font-medium transition-colors \${mode === 'create' ? 'bg-[#2a2826] text-[#f5f3ef]' : 'text-[#8a8682] hover:text-[#d6d2cd]'}\`}>Crear grupo</button>
            <button type="button" onClick={() => { setMode('join'); setError('') }} className={\`rounded-lg px-3 py-2 text-[12px] font-medium transition-colors \${mode === 'join' ? 'bg-[#2a2826] text-[#f5f3ef]' : 'text-[#8a8682] hover:text-[#d6d2cd]'}\`}>Unirme con código</button>
          </div>

          {mode === 'create' ? (
            <form onSubmit={handleCreate} className="mt-6 space-y-4">
              <Field label="Nombre del grupo">
                <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Mañanas, Equipo de fuerza" maxLength={60} />
              </Field>
              <Field label="Tipo">
                <div className="grid grid-cols-2 gap-2">
                  {[{ v: 'amigos', t: 'Amigos', d: 'Todos ven el detalle del avance.' }, { v: 'coach', t: 'Con coach', d: 'El coach y autorizados ven el detalle.' }].map((opt) => (
                    <button key={opt.v} type="button" onClick={() => setType(opt.v)} className={\`rounded-xl border p-3 text-left transition-colors \${type === opt.v ? 'border-[#b8d96a]/35 bg-[#1f2418]' : 'border-[#f5f3ef]/10 bg-[#181716] hover:border-[#f5f3ef]/18'}\`}>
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
`;
fs.writeFileSync('tmp_build_group.cjs', s, 'utf8');
console.log('ok');
