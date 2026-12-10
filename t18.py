from pathlib import Path
s = Path('src/App.jsx').read_text(encoding='utf-8')

anchor = """  const showReminderNotification = useCallback(async ({ test = false } = {}) => {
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
assert anchor in s
new = anchor + r"""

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
  }, [notificationPermission, handleRequestNotificationPermission, showReminderNotification])"""
s = s.replace(anchor, new)
Path('src/App.jsx').write_text(s, encoding='utf-8')
print('ok')
