import { dateKey } from './atlasData'

const PREF_KEY = 'atlas-reminders-v1'

const DEFAULT_PREFS = {
  enabled: false,
  time: '18:00',
  lastNotifiedDate: null,
}

export const REMINDER_MESSAGES = [
  'Hora de mover kilos. Registra tus series de hoy en Atlas.',
  'La constancia pesa más que el ánimo. Registra tu sesión de hoy.',
  'No dejes la sesión sin anotar. Guarda tus cargas del día.',
  'Un registro hoy vale más que una intención mañana. Abre Atlas y anótalo.',
  'Si entrenaste, déjalo registrado. Peso, reps y listo.',
  'Tu progreso se mide con datos. Registra lo que hiciste hoy.',
]

function storageKey(userId) {
  return `${PREF_KEY}:${userId || 'anon'}`
}

function normalizeTime(value) {
  if (typeof value !== 'string') return DEFAULT_PREFS.time
  const match = value.match(/^([01]\d|2[0-3]):([0-5]\d)$/)
  return match ? `${match[1]}:${match[2]}` : DEFAULT_PREFS.time
}

export function loadReminderPrefs(userId) {
  try {
    const raw = localStorage.getItem(storageKey(userId))
    if (!raw) return { ...DEFAULT_PREFS }
    const parsed = JSON.parse(raw)
    return {
      enabled: Boolean(parsed?.enabled),
      time: normalizeTime(parsed?.time),
      lastNotifiedDate: typeof parsed?.lastNotifiedDate === 'string' ? parsed.lastNotifiedDate : null,
    }
  } catch {
    return { ...DEFAULT_PREFS }
  }
}

export function saveReminderPrefs(userId, prefs) {
  const next = {
    enabled: Boolean(prefs?.enabled),
    time: normalizeTime(prefs?.time),
    lastNotifiedDate: typeof prefs?.lastNotifiedDate === 'string' ? prefs.lastNotifiedDate : null,
  }
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(next))
  } catch {
    // ignore storage errors (private mode/quota)
  }
  return next
}

export function getNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  const value = Notification.permission
  if (value === 'granted' || value === 'denied' || value === 'default') return value
  return 'default'
}

export async function requestNotificationPermission() {
  const current = getNotificationPermission()
  if (current === 'unsupported' || current === 'granted' || current === 'denied') return current
  try {
    const result = await Notification.requestPermission()
    if (result === 'granted' || result === 'denied' || result === 'default') return result
    return 'default'
  } catch {
    return getNotificationPermission()
  }
}

export function todayKey(now = new Date()) {
  return dateKey(now)
}

export function hasLoggedToday(history, now = new Date()) {
  const today = todayKey(now)
  return (history ?? []).some((set) => {
    const value = set?.created_at
    if (!value) return false
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return false
    return dateKey(d) === today
  })
}

export function isAfterReminderTime(time, now = new Date()) {
  const [hours, minutes] = normalizeTime(time).split(':').map(Number)
  const target = new Date(now)
  target.setHours(hours, minutes, 0, 0)
  return now.getTime() >= target.getTime()
}

export function pickDailyMessage(dayKeyValue = todayKey()) {
  const key = String(dayKeyValue || todayKey())
  let hash = 0
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0
  }
  return REMINDER_MESSAGES[hash % REMINDER_MESSAGES.length]
}

export function getReminderPermissionLabel(permission) {
  switch (permission) {
    case 'granted':
      return 'Activadas en el navegador'
    case 'denied':
      return 'Bloqueadas por el navegador'
    case 'unsupported':
      return 'No disponibles en este navegador'
    default:
      return 'Permiso sin definir'
  }
}
