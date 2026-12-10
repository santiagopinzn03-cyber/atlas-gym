from pathlib import Path
s = Path('src/components/Dashboard.jsx').read_text(encoding='utf-8')

old = """  const stats = useMemo(
    () => ({
      streak: getStreak(history),
      tonnage: getWeeklyTonnage(history),
      sessions: getWeeklySessions(history),
      lastSet: history[0] ?? null,
      volumes: getDailyVolumes(history),
      days: getWeekDays(),
    }),
    [history],
  )"""
new = """  const [now, setNow] = useState(() => new Date())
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
  }"""
if old not in s:
    print('NOT FOUND')
    raise SystemExit(1)
Path('src/components/Dashboard.jsx').write_text(s.replace(old, new), encoding='utf-8')
print('ok')
