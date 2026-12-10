from pathlib import Path
s = Path('src/App.jsx').read_text(encoding='utf-8')

old = """  useEffect(() => {
    if (!isSupabaseConfigured) return"""
# insert reminder-related effects before the auth effect? easier to add after existing effects by anchor.
anchor = """  const refreshData = useCallback(async () => {
    if (!session) return
    setDataError('')
    const [records, exercises] = await Promise.all([
      fetchHistory(session.user.id),
      fetchCustomExercises(session.user.id),
    ])
    setHistory(records)
    setCustomExercises(exercises)
  }, [session])"""
assert anchor in s
new = anchor + r"""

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
  }, [notificationPermission])"""
s = s.replace(anchor, new)

# add handlers before handleSelectGroup
old2 = """  const handlePeriodChange = useCallback((nextPeriod, nextMonthOffset = 0) => {
    setPeriod(nextPeriod)
    setMonthOffset(nextPeriod === 'month' ? nextMonthOffset : 0)
  }, [])"""
new2 = """  const handlePeriodChange = useCallback((nextPeriod, nextMonthOffset = 0) => {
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
  }, [history, updateReminderPrefs])"""
assert old2 in s
s = s.replace(old2, new2)

Path('src/App.jsx').write_text(s, encoding='utf-8')
print('ok')
