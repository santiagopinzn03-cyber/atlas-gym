import { useCallback, useEffect, useState } from 'react'
import {
  BarChart3,
  Dumbbell,
  History,
  Home,
  LoaderCircle,
  LogOut,
  Pencil,
  ShieldAlert,
  Trophy,
  UserRound,
  Users,
} from 'lucide-react'
import AtlasLogin from './components/AtlasLogin'
import Dashboard from './components/Dashboard'
import HistoryView from './components/HistoryView'
import ProgressView from './components/ProgressView'
import SummaryView from './components/SummaryView'
import WorkoutView from './components/WorkoutView'
import GroupView from './components/GroupView'
import { MUSCLE_GROUPS } from './lib/atlasData'
import { fetchCustomExercises, fetchHistory } from './lib/historyStore'
import {
  getNotificationPermission,
  getReminderPermissionLabel,
  hasLoggedToday,
  isAfterReminderTime,
  loadReminderPrefs,
  pickDailyMessage,
  requestNotificationPermission,
  saveReminderPrefs,
  todayKey,
} from './lib/reminders'
import { isSupabaseConfigured, supabase } from './supabaseClient'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Inicio', icon: Home },
  { id: 'workout', label: 'Entrenar', icon: Dumbbell },
  { id: 'group', label: 'Grupo', icon: Users },
  { id: 'history', label: 'Historial', icon: History },
  { id: 'progress', label: 'Progreso', icon: BarChart3 },
  { id: 'summary', label: 'Resumen', icon: Trophy },
]

function nombreDelUsuario(user) {
  const metadata = user?.user_metadata ?? {}
  return metadata.display_name || metadata.full_name || metadata.name || ''
}

function primerNombre(nombre) {
  return nombre.trim().split(/\s+/)[0] || 'atleta'
}

function Brand({ compact = false }) {
  return (
    <div className="flex items-center gap-3">
      <img
        src="/brand/atlas-logo.jpg"
        alt=""
        className="h-9 w-9 shrink-0 rounded-lg object-cover"
        draggable="false"
      />
      {!compact && (
        <span className="font-display text-[15px] font-semibold tracking-[0.12em] text-[#e6e2dd]">
          Atlas
        </span>
      )}
    </div>
  )
}

function NavButton({ item, active, onClick, compact = false }) {
  const Icon = item.icon

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-center gap-3 rounded-lg text-[13px] font-medium transition-colors duration-150 ${
        compact ? 'flex-1 flex-col gap-1 px-1 py-2 text-[10px]' : 'w-full px-3 py-2.5'
      } ${
        active
          ? 'bg-[#2a2826] text-[#f5f3ef]'
          : 'text-[#8a8682] hover:bg-[#1d1b1a] hover:text-[#d6d2cd]'
      }`}
      aria-current={active ? 'page' : undefined}
    >
      <Icon className={compact ? 'h-[18px] w-[18px]' : 'h-[18px] w-[18px]'} strokeWidth={1.6} aria-hidden="true" />
      {item.label}
    </button>
  )
}

function LoadingScreen() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-[#141312] text-[#8a8682]">
      <div className="flex items-center gap-3">
        <img
          src="/brand/atlas-logo.jpg"
          alt="Atlas"
          className="h-11 w-11 rounded-lg object-cover"
          draggable="false"
        />
        <span className="font-display text-[18px] font-semibold tracking-[0.12em] text-[#e6e2dd]">Atlas</span>
      </div>
      <div className="flex items-center gap-2 text-[13px]">
        <LoaderCircle className="h-4 w-4 animate-spin text-[#b8d96a]" aria-hidden="true" />
        Cargando sesión
      </div>
    </div>
  )
}

function ConfigurationScreen() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#141312] px-5 text-[#d6d2cd]">
      <div className="panel-strong w-full max-w-lg rounded-2xl p-8">
        <ShieldAlert className="h-7 w-7 text-[#d9b46a]" aria-hidden="true" />
        <h1 className="mt-6 font-display text-2xl font-semibold text-[#f5f3ef]">Configuración requerida</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#9a9692]">
          Atlas no muestra datos hasta validar la sesión con Supabase. Configura las variables de
          entorno y vuelve a desplegar la aplicación.
        </p>
        <div className="mt-6 rounded-xl border border-[#f5f3ef]/10 bg-[#141312] p-4 font-mono text-xs text-[#b8d96a]">
          VITE_SUPABASE_URL
          <br />
          VITE_SUPABASE_ANON_KEY
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured)
  const [history, setHistory] = useState([])
  const [customExercises, setCustomExercises] = useState([])
  const [dataLoading, setDataLoading] = useState(false)
  const [dataError, setDataError] = useState('')
  const [view, setView] = useState('dashboard')
  const [period, setPeriod] = useState('week')
  const [monthOffset, setMonthOffset] = useState(0)
  const [selectedGroup, setSelectedGroup] = useState(MUSCLE_GROUPS[0])
  const [retryToken, setRetryToken] = useState(0)
  const [profileOpen, setProfileOpen] = useState(false)
  const [profileName, setProfileName] = useState('')
  const [profileError, setProfileError] = useState('')
  const [profileSaving, setProfileSaving] = useState(false)
  const [reminderPrefs, setReminderPrefs] = useState(() => loadReminderPrefs(null))
  const [notificationPermission, setNotificationPermission] = useState(() => getNotificationPermission())

  const nombre = nombreDelUsuario(session?.user)
  const saludo = primerNombre(nombre)
  const avatarUrl = session?.user?.user_metadata?.avatar_url || ''

  useEffect(() => {
    if (!isSupabaseConfigured) return

    let active = true

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setAuthLoading(false)
      setDataLoading(Boolean(data.session))
    })

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      setAuthLoading(false)
      setDataLoading(Boolean(nextSession))
      if (!nextSession) {
        setHistory([])
        setCustomExercises([])
        setDataError('')
        setView('dashboard')
      }
    })

    return () => {
      active = false
      authListener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!session) return

    let active = true

    Promise.all([fetchHistory(session.user.id), fetchCustomExercises(session.user.id)])
      .then(([records, exercises]) => {
        if (active) {
          setHistory(records)
          setCustomExercises(exercises)
        }
      })
      .catch((error) => {
        if (active) setDataError(error.message || 'No se pudieron cargar tus datos.')
      })
      .finally(() => {
        if (active) setDataLoading(false)
      })

    return () => {
      active = false
    }
  }, [session, retryToken])

  const refreshData = useCallback(async () => {
    if (!session) return
    setDataError('')
    const [records, exercises] = await Promise.all([
      fetchHistory(session.user.id),
      fetchCustomExercises(session.user.id),
    ])
    setHistory(records)
    setCustomExercises(exercises)
  }, [session])

  useEffect(() => {
    const userId = session?.user?.id ?? null
    setReminderPrefs(loadReminderPrefs(userId))
    setNotificationPermission(getNotificationPermission())
  }, [session?.user?.id])

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  }, [])

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return undefined
    function handleMessage(event) {
      const data = event.data || {}
      if (data.type === 'atlas:open' && typeof data.view === 'string') {
        setView(data.view)
      }
    }
    navigator.serviceWorker.addEventListener('message', handleMessage)
    return () => navigator.serviceWorker.removeEventListener('message', handleMessage)
  }, [])

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const open = params.get('open')
      if (open === 'workout') {
        setView('workout')
        params.delete('open')
        const next = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}${window.location.hash}`
        window.history.replaceState({}, '', next)
      }
    } catch {
      // ignore URL parsing errors
    }
  }, [])

  useEffect(() => {
    if (notificationPermission !== 'default') return undefined
    if (typeof document === 'undefined') return undefined
    function syncPermission() {
      if (document.visibilityState === 'visible') setNotificationPermission(getNotificationPermission())
    }
    document.addEventListener('visibilitychange', syncPermission)
    window.addEventListener('focus', syncPermission)
    return () => {
      document.removeEventListener('visibilitychange', syncPermission)
      window.removeEventListener('focus', syncPermission)
    }
  }, [notificationPermission])

  const handleCustomExerciseAdded = useCallback((exercise) => {
    setCustomExercises((anterior) => [exercise, ...anterior])
  }, [])

  const handlePeriodChange = useCallback((nextPeriod, nextMonthOffset = 0) => {
    setPeriod(nextPeriod)
    setMonthOffset(nextPeriod === 'month' ? nextMonthOffset : 0)
  }, [])

  const updateReminderPrefs = useCallback((patch) => {
    const userId = session?.user?.id ?? null
    setReminderPrefs((current) => {
      const next = { ...current, ...patch }
      return saveReminderPrefs(userId, next)
    })
  }, [session?.user?.id])

  const handleRequestNotificationPermission = useCallback(async () => {
    const result = await requestNotificationPermission()
    setNotificationPermission(result)
    return result
  }, [])

  const showReminderNotification = useCallback(async ({ test = false } = {}) => {
    if (!('serviceWorker' in navigator)) return { ok: false, reason: 'unsupported' }
    const registration = await navigator.serviceWorker.ready
    if (!registration?.showNotification) return { ok: false, reason: 'unsupported' }
    const now = new Date()
    const key = todayKey(now)
    const alreadyLogged = hasLoggedToday(history, now)
    const title = 'Atlas'
    const body = test
      ? (alreadyLogged
        ? 'Prueba: ya registraste una sesión hoy. Buen trabajo.'
        : 'Prueba: recordatorio activo. Cuando llegue la hora, Atlas te avisará para registrar tu sesión.')
      : pickDailyMessage(key)

    await registration.showNotification(title, {
      body,
      icon: '/brand/atlas-logo.jpg',
      badge: '/brand/atlas-logo.jpg',
      tag: test ? 'atlas-reminder-test' : 'atlas-daily-reminder',
      renotify: Boolean(test),
      data: { view: 'workout', url: '/?open=workout' },
    })
    if (!test) {
      updateReminderPrefs({ lastNotifiedDate: key })
    }
    return { ok: true }
  }, [history, updateReminderPrefs])

  useEffect(() => {
    if (!session) return undefined
    if (!reminderPrefs.enabled) return undefined
    if (notificationPermission !== 'granted') return undefined
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return undefined

    let cancelled = false

    async function maybeNotify() {
      const now = new Date()
      const key = todayKey(now)
      if (reminderPrefs.lastNotifiedDate === key) return
      if (!isAfterReminderTime(reminderPrefs.time, now)) return
      if (hasLoggedToday(history, now)) return
      try {
        await showReminderNotification({ test: false })
      } catch {
        // ignore notification errors
      }
    }

    maybeNotify()
    const id = window.setInterval(() => {
      if (!cancelled) maybeNotify()
    }, 60000)

    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [session, reminderPrefs.enabled, reminderPrefs.time, reminderPrefs.lastNotifiedDate, notificationPermission, history, showReminderNotification])

  const handleTestReminder = useCallback(async () => {
    let permission = notificationPermission
    if (permission === 'default') {
      permission = await handleRequestNotificationPermission()
    }
    if (permission !== 'granted') return { ok: false, reason: permission }
    return showReminderNotification({ test: true })
  }, [notificationPermission, handleRequestNotificationPermission, showReminderNotification])

  function abrirPerfil() {
    setProfileName(nombre)
    setProfileError('')
    setProfileOpen(true)
  }

  async function handleProfileSubmit(event) {
    event.preventDefault()
    const nuevoNombre = profileName.trim()

    if (!nuevoNombre) {
      setProfileError('Escribe tu nombre para guardarlo.')
      return
    }

    setProfileSaving(true)
    setProfileError('')

    const { error } = await supabase.auth.updateUser({
      data: { ...(session?.user?.user_metadata ?? {}), display_name: nuevoNombre },
    })

    if (error) {
      setProfileError('No se pudo guardar tu nombre. Inténtalo de nuevo.')
    } else {
      setSession((actual) =>
        actual
          ? {
              ...actual,
              user: {
                ...actual.user,
                user_metadata: { ...actual.user.user_metadata, display_name: nuevoNombre },
              },
            }
          : actual,
      )
      setProfileOpen(false)
    }

    setProfileSaving(false)
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    setSession(null)
    setHistory([])
    setCustomExercises([])
    setDataError('')
    setView('dashboard')
  }

  function handleSelectGroup(groupId) {
    const group = MUSCLE_GROUPS.find((item) => item.id === groupId) ?? MUSCLE_GROUPS[0]
    setSelectedGroup(group)
    setView('workout')
  }

  if (!isSupabaseConfigured) {
    return <ConfigurationScreen />
  }

  if (authLoading) {
    return <LoadingScreen />
  }

  if (!session) {
    return <AtlasLogin />
  }

  function renderView() {
    switch (view) {
      case 'workout':
        return (
          <WorkoutView
            group={selectedGroup}
            history={history}
            customExercises={customExercises}
            userId={session.user.id}
            onBack={() => setView('dashboard')}
            onSetsSaved={refreshData}
            onCustomExerciseAdded={handleCustomExerciseAdded}
            onNavigate={setView}
          />
        )
      case 'history':
        return (
          <HistoryView
            history={history}
            userId={session.user.id}
            onNavigate={setView}
          />
        )
      case 'progress':
        return (
          <ProgressView
            history={history}
            period={period}
            monthOffset={monthOffset}
            onPeriodChange={handlePeriodChange}
          />
        )
      case 'group':
        return <GroupView user={session.user} userId={session.user.id} />
      case 'summary':
        return (
          <SummaryView
            history={history}
            period={period}
            monthOffset={monthOffset}
            onPeriodChange={handlePeriodChange}
            onNavigate={setView}
          />
        )
      default:
        return (
          <Dashboard
            history={history}
            customExercises={customExercises}
            firstName={saludo}
            onEditName={abrirPerfil}
            onSelectGroup={handleSelectGroup}
            onNavigate={setView}
            reminderPrefs={reminderPrefs}
            onChangeReminderPrefs={updateReminderPrefs}
            notificationPermission={notificationPermission}
            notificationPermissionLabel={getReminderPermissionLabel(notificationPermission)}
            onRequestNotificationPermission={handleRequestNotificationPermission}
            onTestReminder={handleTestReminder}
          />
        )
    }
  }

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-[#141312] text-[#e6e2dd]">
      <div className="relative flex min-h-dvh">
        <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-[#f5f3ef]/8 bg-[#161514] px-4 py-6 lg:flex">
          <div className="px-2">
            <Brand />
          </div>

          <nav className="mt-10 space-y-1">
            {NAV_ITEMS.map((item) => (
              <NavButton
                key={item.id}
                item={item}
                active={view === item.id}
                onClick={() => setView(item.id)}
              />
            ))}
          </nav>

          <div className="mt-auto">
            <div className="rounded-xl border border-[#f5f3ef]/8 bg-[#1a1918] p-4">
              <div className="flex items-center gap-3">
                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#f5f3ef]/10 bg-[#242220] text-[#a8a4a0]">
                  <UserRound className="h-4 w-4" aria-hidden="true" />
                  {avatarUrl && (
                    <img
                      src={avatarUrl}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover"
                      onError={(event) => {
                        event.currentTarget.style.display = 'none'
                      }}
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-[13px] font-medium text-[#f5f3ef]" title={nombre || 'Atleta'}>
                      {nombre || 'Atleta'}
                    </p>
                    <button
                      type="button"
                      onClick={abrirPerfil}
                      aria-label="Editar nombre"
                      className="shrink-0 rounded-md p-1 text-[#7a7672] transition-colors hover:bg-[#2a2826] hover:text-[#e6e2dd]"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="text-[11px] text-[#7a7672]">Sesión activa</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-[#f5f3ef]/10 bg-transparent px-3 py-2 text-[12px] font-medium text-[#9a9692] transition-colors hover:border-[#f5f3ef]/18 hover:text-[#e6e2dd]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Cerrar sesión
              </button>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#f5f3ef]/8 bg-[#141312]/95 px-4 py-3 backdrop-blur-sm lg:hidden">
            <Brand compact />
            <button
              type="button"
              onClick={handleSignOut}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#f5f3ef]/10 bg-[#1d1b1a] text-[#9a9692]"
              aria-label="Cerrar sesión"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10">
            {dataLoading && (
              <div className="mb-5 flex items-center gap-2 text-[12px] text-[#8a8682]">
                <LoaderCircle className="h-3.5 w-3.5 animate-spin text-[#b8d96a]" aria-hidden="true" />
                Sincronizando datos
              </div>
            )}

            {dataError && (
              <div className="mb-6 flex flex-col gap-3 rounded-xl border border-[#d97a6a]/25 bg-[#2a1d1b] p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[13px] text-[#e8b8ae]">
                  No se pudieron cargar tus datos: {dataError}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setDataLoading(true)
                    setDataError('')
                    setRetryToken((token) => token + 1)
                  }}
                  className="shrink-0 rounded-lg border border-[#f5f3ef]/12 px-3 py-1.5 text-[12px] font-medium text-[#e6e2dd] transition-colors hover:bg-[#332826]"
                >
                  Reintentar
                </button>
              </div>
            )}

            {renderView()}
          </main>

          <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 flex border-t border-[#f5f3ef]/10 bg-[#161514]/96 px-2 pt-2 backdrop-blur-sm lg:hidden">
            {NAV_ITEMS.map((item) => (
              <NavButton
                key={item.id}
                item={item}
                active={view === item.id}
                onClick={() => setView(item.id)}
                compact
              />
            ))}
          </nav>
        </div>
      </div>

      {profileOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-5"
          onClick={() => setProfileOpen(false)}
        >
          <div
            className="panel-strong w-full max-w-md rounded-2xl p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-perfil"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="titulo-perfil" className="font-display text-xl font-semibold text-[#f5f3ef]">
              Nombre en Atlas
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-[#9a9692]">
              Este nombre se muestra en el panel.
            </p>

            {profileError && (
              <p className="mt-4 rounded-lg border border-[#d97a6a]/25 bg-[#2a1d1b] px-3 py-2 text-[13px] text-[#e8b8ae]">
                {profileError}
              </p>
            )}

            <form onSubmit={handleProfileSubmit} className="mt-5">
              <label className="block">
                <span className="text-[12px] font-medium text-[#b8b4b0]">Nombre</span>
                <input
                  type="text"
                  value={profileName}
                  onChange={(event) => setProfileName(event.target.value)}
                  autoFocus
                  autoComplete="name"
                  className="mt-1.5 w-full rounded-lg border border-[#f5f3ef]/12 bg-[#141312] px-4 py-3 text-[14px] text-[#f5f3ef] outline-none transition-colors placeholder:text-[#6a6662] focus:border-[#b8d96a]/60"
                />
              </label>

              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="flex-1 rounded-lg border border-[#f5f3ef]/12 bg-transparent px-4 py-3 text-[13px] font-medium text-[#d6d2cd] transition-colors hover:bg-[#2a2826]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={profileSaving}
                  className="flex-1 rounded-lg bg-[#e6e2dd] px-4 py-3 text-[13px] font-semibold text-[#141312] transition-colors hover:bg-[#f5f3ef] disabled:opacity-60"
                >
                  {profileSaving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
