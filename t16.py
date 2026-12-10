from pathlib import Path
s = Path('src/App.jsx').read_text(encoding='utf-8')

old = """import { MUSCLE_GROUPS } from './lib/atlasData'
import { fetchCustomExercises, fetchHistory } from './lib/historyStore'
import { isSupabaseConfigured, supabase } from './supabaseClient'"""
new = """import { MUSCLE_GROUPS } from './lib/atlasData'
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
import { isSupabaseConfigured, supabase } from './supabaseClient'"""
assert old in s
s = s.replace(old, new)

old2 = """  const [retryToken, setRetryToken] = useState(0)
  const [profileOpen, setProfileOpen] = useState(false)
  const [profileName, setProfileName] = useState('')
  const [profileError, setProfileError] = useState('')
  const [profileSaving, setProfileSaving] = useState(false)"""
new2 = """  const [retryToken, setRetryToken] = useState(0)
  const [profileOpen, setProfileOpen] = useState(false)
  const [profileName, setProfileName] = useState('')
  const [profileError, setProfileError] = useState('')
  const [profileSaving, setProfileSaving] = useState(false)
  const [reminderPrefs, setReminderPrefs] = useState(() => loadReminderPrefs(null))
  const [notificationPermission, setNotificationPermission] = useState(() => getNotificationPermission())"""
assert old2 in s
s = s.replace(old2, new2)

Path('src/App.jsx').write_text(s, encoding='utf-8')
print('ok')
