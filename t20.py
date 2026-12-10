from pathlib import Path
s = Path('src/components/Dashboard.jsx').read_text(encoding='utf-8')

old = """import { useMemo } from 'react'
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Flame,
  Pencil,
  Weight,
} from 'lucide-react'"""
new = """import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Bell,
  CalendarDays,
  ChevronRight,
  Flame,
  Pencil,
  Weight,
} from 'lucide-react'"""
if old in s:
    s = s.replace(old, new)

old2 = """import {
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
} from '../lib/atlasData'"""
new2 = """import {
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
import { hasLoggedToday, isAfterReminderTime } from '../lib/reminders'"""
if old2 in s:
    s = s.replace(old2, new2)

old3 = """export default function Dashboard({ history, customExercises, firstName, onEditName, onSelectGroup, onNavigate }) {"""
new3 = """export default function Dashboard({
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
}) {"""
if old3 in s:
    s = s.replace(old3, new3)

Path('src/components/Dashboard.jsx').write_text(s, encoding='utf-8')
print('ok')
