import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Bell,
  CalendarDays,
  ChevronRight,
  Flame,
  Pencil,
  Weight,
} from 'lucide-react'
import {
  EXERCISES,
  MUSCLE_GROUPS,
  formatKg,
  formatLongDate,
  getDailyVolumes,
  getDaysAgoLabel,
  getStreak,
  getWeeklySessions,
  getWeeklyTonnage,
  getWeekDays,
} from '../lib/atlasData'
import { hasLoggedToday, isAfterReminderTime } from '../lib/reminders'

function StatCard({ label, value, detail }) {
  return (
    <div className="panel rounded-2xl p-5">
      <p className="text-[12px] font-medium text-[#8a8682]">{label}</p>
      <p className="mt-3 font-display text-2xl font-semibold tracking-tight text-[#f5f3ef] num">{value}</p>
      <p className="mt-1 text-[12px] text-[#6f6b67]">{detail}</p>
    </div>
  )
}

export default function Dashboard({
  history,
  customExercises,
  firstName,
  onEditName,
  onSelectGroup,
  onNavigate,
  reminderPrefs,
  onChangeReminderPrefs,
  notificationPermission,
  notificationPermissionLabel,
  onRequestNotificationPermission,
  onTestReminder,
}) {
  const contarEjercicios = (group) => {
    const total = group.exerciseIds.length + customExercises.filter((item) => item.group === group.id).length
    return `${total} ${total === 1 ? 'ejercicio' : 'ejercicios'}`
  }

  const [now, setNow] = useState(() => new Date())
  const [bannerDismissed, setBannerDismissed] = useState(false)
  const [testFeedback, setTestFeedback] = useState('')
  const [requestingPermission, setRequestingPermission] = useState(false)

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60000)
    return () => window.clearInterval(id)
  }, [])

  const stats = useMemo(
    () => ({
      streak: getStreak(history),
      tonnage: getWeeklyTonnage(history),
      sessions: getWeeklySessions(history),
      lastSet: history[0] ?? null,
      volumes: getDailyVolumes(history),
      days: getWeekDays(),
    }),
    [history],
  )

  const loggedToday = useMemo(() => hasLoggedToday(history, now), [history, now])
  const reminderTime = reminderPrefs?.time || '18:00'
  const remindersEnabled = Boolean(reminderPrefs?.enabled)
  const afterReminderTime = isAfterReminderTime(reminderTime, now)
  const showReminderBanner = remindersEnabled && afterReminderTime && !loggedToday && !bannerDismissed

  async function handleToggleReminders() {
    const nextEnabled = !remindersEnabled
    if (nextEnabled && notificationPermission === 'default') {
      setRequestingPermission(true)
      await onRequestNotificationPermission()
      setRequestingPermission(false)
    }
    onChangeReminderPrefs({ enabled: nextEnabled })
  }

  async function handleTest() {
    setTestFeedback('')
    setRequestingPermission(true)
    const result = await onTestReminder()
    setRequestingPermission(false)
    if (result?.ok) {
      setTestFeedback('Notificación de prueba enviada.')
    } else if (result?.reason === 'denied') {
      setTestFeedback('Permiso bloqueado por el navegador.')
    } else if (result?.reason === 'unsupported') {
      setTestFeedback('Notificaciones no disponibles en este navegador.')
    } else {
      setTestFeedback('No se pudo enviar la prueba.')
    }
    window.setTimeout(() => setTestFeedback(''), 3000)
  }

  const lastGroup = stats.lastSet
    ? MUSCLE_GROUPS.find((group) => group.id === stats.lastSet.muscle_group) ?? MUSCLE_GROUPS[0]
    : MUSCLE_GROUPS[0]

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12px] font-medium tracking-[0.14em] text-[#8a8682] uppercase">
            Panel
          </p>
          <div className="mt-3 flex items-center gap-2">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#f5f3ef] sm:text-4xl">
              Tu entrenamiento
            </h1>
            <button
              type="button"
              onClick={onEditName}
              aria-label="Editar nombre"
              className="rounded-lg border border-[#f5f3ef]/10 bg-transparent p-2 text-[#7a7672] transition-colors hover:border-[#f5f3ef]/18 hover:text-[#e6e2dd]"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-[#9a9692]">
            {firstName ? `${firstName}, ` : ''}elige un grupo muscular para registrar tu sesión.
          </p>
        </div>
        <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-[#f5f3ef]/10 bg-[#1d1b1a] px-3 py-2 text-[12px] text-[#a8a4a0]">
          <CalendarDays className="h-4 w-4 text-[#8a8682]" aria-hidden="true" />
          {formatLongDate()}
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard
          label="Racha"
          value={`${stats.streak} ${stats.streak === 1 ? 'día' : 'días'}`}
          detail="Días consecutivos con registro"
        />
        <StatCard
          label="Volumen semanal"
          value={`${formatKg(stats.tonnage)} kg`}
          detail="Suma de peso por repeticiones"
        />
        <StatCard
          label="Sesiones"
          value={`${stats.sessions}/7`}
          detail="Días con registro esta semana"
        />
        <StatCard
          label="Series registradas"
          value={history.length}
          detail={history.length ? 'Total en tu historial' : 'Aún no hay registros'}
        />
      </section>

      {showReminderBanner && (
        <section className="panel rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 rounded-lg border border-[#f5f3ef]/10 bg-[#242220] p-2.5 text-[#b8d96a]">
                <Bell className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
              </div>
              <div>
                <p className="text-[14px] font-medium text-[#f5f3ef]">Aún no hay registro hoy</p>
                <p className="mt-1 text-[13px] leading-relaxed text-[#9a9692]">
                  Son más de las <span className="num text-[#d6d2cd]">{reminderTime}</span>. Si entrenaste, registra tus series para no perder el seguimiento.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                className="rounded-lg px-3 py-2 text-[12px] font-medium text-[#8a8682] transition-colors hover:bg-[#242220] hover:text-[#d6d2cd]"
              >
                Ahora no
              </button>
              <button
                type="button"
                onClick={() => onNavigate('workout')}
                className="rounded-lg bg-[#e6e2dd] px-4 py-2.5 text-[12px] font-semibold text-[#141312] transition-colors hover:bg-[#f5f3ef]"
              >
                Registrar sesión
              </button>
            </div>
          </div>
        </section>
      )}

      {stats.lastSet && (
        <section className="panel rounded-2xl p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="mt-0.5 rounded-lg border border-[#f5f3ef]/10 bg-[#242220] p-2.5 text-[#b8d96a]">
                <Weight className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
              </div>
              <div>
                <p className="text-[12px] font-medium text-[#8a8682]">
                  Último registro · {getDaysAgoLabel(stats.lastSet.created_at)}
                </p>
                <p className="mt-2 font-display text-xl font-semibold text-[#f5f3ef]">
                  {EXERCISES[stats.lastSet.exercise_id]?.name ?? stats.lastSet.exercise_name}
                </p>
                <p className="mt-2 text-[14px] text-[#a8a4a0]">
                  <span className="font-medium text-[#e6e2dd] num">
                    {formatKg(stats.lastSet.weight_kg)} kg × {stats.lastSet.reps} reps
                  </span>
                  <span className="text-[#6f6b67]"> · {lastGroup.name}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectGroup(lastGroup.id)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#e6e2dd] px-5 py-3 text-[13px] font-semibold text-[#141312] transition-colors hover:bg-[#f5f3ef]"
            >
              Continuar con {lastGroup.name.toLowerCase()}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#f5f3ef]">Grupos musculares</h2>
            <p className="mt-1 text-[13px] text-[#8a8682]">Selecciona un grupo para empezar a registrar.</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('workout')}
            className="hidden text-[13px] font-medium text-[#a8a4a0] transition-colors hover:text-[#e6e2dd] sm:block"
          >
            Ir a entrenar
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {MUSCLE_GROUPS.map((group) => {
            const Icon = group.icon
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => onSelectGroup(group.id)}
                className="panel panel-interactive group flex flex-col items-start rounded-2xl p-4 text-left"
              >
                <div className="rounded-lg border border-[#f5f3ef]/8 bg-[#242220] p-2.5 text-[#b8b4b0]">
                  <Icon className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
                </div>
                <p className="mt-5 font-display text-[15px] font-medium text-[#f5f3ef]">{group.name}</p>
                <p className="mt-1 text-[12px] text-[#7a7672]">{contarEjercicios(group)}</p>
                <div className="mt-4 flex w-full items-center justify-between text-[#6f6b67]">
                  <span className="text-[11px]">Abrir</span>
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </div>
              </button>
            )
          })}
        </div>
      </section>

      <section className="panel rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#8a8682]" aria-hidden="true" />
              <h2 className="font-display text-[15px] font-semibold text-[#f5f3ef]">Recordatorios</h2>
            </div>
            <p className="mt-1 text-[12px] leading-relaxed text-[#7a7672]">
              Aviso diario opcional para registrar tu sesión. Sin servidor push: funciona cuando Atlas está abierto (o al abrirlo).
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={remindersEnabled}
            onClick={handleToggleReminders}
            className={`inline-flex w-fit items-center gap-2 rounded-lg border px-3 py-2 text-[12px] font-medium transition-colors ${
              remindersEnabled
                ? 'border-[#b8d96a]/30 bg-[#1f2418] text-[#d6e2bc]'
                : 'border-[#f5f3ef]/12 bg-transparent text-[#a8a4a0] hover:bg-[#242220]'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${remindersEnabled ? 'bg-[#b8d96a]' : 'bg-[#6f6b67]'}`} aria-hidden="true" />
            {remindersEnabled ? 'Activados' : 'Desactivados'}
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-[180px_1fr] sm:items-end">
          <label className="block">
            <span className="mb-1.5 block text-[12px] font-medium text-[#b8b4b0]">Hora preferida</span>
            <input
              type="time"
              value={reminderTime}
              onChange={(e) => onChangeReminderPrefs({ time: e.target.value || '18:00' })}
              className="w-full rounded-lg border border-[#f5f3ef]/12 bg-[#141312] px-3 py-2.5 text-[13px] text-[#f5f3ef] outline-none transition-colors focus:border-[#b8d96a]/60"
            />
          </label>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[12px] text-[#8a8682]">
                Permiso del navegador: <span className="text-[#d6d2cd]">{notificationPermissionLabel}</span>
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#6f6b67]">
                {notificationPermission === 'denied'
                  ? 'Está bloqueado. Habilítalo en la configuración del sitio del navegador.'
                  : notificationPermission === 'unsupported'
                    ? 'Este navegador no soporta notificaciones.'
                    : loggedToday
                      ? 'Hoy ya registraste una sesión; no se enviará el recordatorio.'
                      : 'Si pasa la hora y no hay registro hoy, Atlas te lo recordará.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleTest}
              disabled={requestingPermission || notificationPermission === 'unsupported'}
              className="inline-flex w-fit items-center gap-2 rounded-lg border border-[#f5f3ef]/12 bg-transparent px-3 py-2 text-[12px] font-medium text-[#d6d2cd] transition-colors hover:bg-[#242220] disabled:opacity-50"
            >
              {requestingPermission ? 'Enviando...' : 'Enviar prueba'}
            </button>
          </div>
        </div>

        {testFeedback && (
          <p className="mt-4 text-[12px] text-[#b8d96a]">{testFeedback}</p>
        )}
      </section>

      <section className="panel rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[15px] font-semibold text-[#f5f3ef]">Esta semana</h2>
            <p className="mt-1 text-[12px] text-[#7a7672]">Volumen por día. Objetivo de referencia: 8.000 kg.</p>
          </div>
          <div className="flex items-center gap-2 text-[12px] text-[#8a8682]">
            <Flame className="h-4 w-4 text-[#b8d96a]" aria-hidden="true" />
            <span className="num">{stats.streak}</span> {stats.streak === 1 ? 'día seguido' : 'días seguidos'}
          </div>
        </div>
        <div className="mt-6 grid grid-cols-7 gap-2 sm:gap-3">
          {stats.days.map((day) => {
            const volume = stats.volumes[day.key] ?? 0
            const intensity = Math.min(volume / 8000, 1)
            return (
              <div key={day.key} className="flex flex-col items-center gap-2">
                <span className={`text-[11px] ${day.isToday ? 'font-medium text-[#f5f3ef]' : 'text-[#6f6b67]'}`}>
                  {day.label}
                </span>
                <div
                  className={`flex h-16 w-full items-end justify-center rounded-lg border ${
                    day.isToday ? 'border-[#b8d96a]/35 bg-[#1f221a]' : 'border-[#f5f3ef]/6 bg-[#181716]'
                  }`}
                >
                  <div
                    className="w-full max-w-[28px] rounded-t-[4px] bg-[#b8d96a] transition-[height] duration-300"
                    style={{ height: `${Math.max(intensity * 100, volume > 0 ? 10 : 3)}%`, opacity: volume ? 0.35 + intensity * 0.65 : 0.08 }}
                  />
                </div>
                <span className="text-[10px] text-[#6f6b67] num">{volume ? `${Math.round(volume / 1000)}k` : '·'}</span>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
