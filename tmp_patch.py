from pathlib import Path
s = Path('src/App.jsx').read_text(encoding='utf-8')
old = "  { id: 'workout', label: 'Entrenar', icon: Dumbbell },\n  { id: 'history', label: 'Historial', icon: History },"
new = "  { id: 'workout', label: 'Entrenar', icon: Dumbbell },\n  { id: 'group', label: 'Grupo', icon: Users },\n  { id: 'history', label: 'Historial', icon: History },"
if old not in s:
    print('nav not found')
else:
    s = s.replace(old, new)
old2 = "import WorkoutView from './components/WorkoutView'"
if "GroupView" not in s:
    s = s.replace(old2, old2 + "\nimport GroupView from './components/GroupView'")
if "Users," not in s:
    s = s.replace("  UserRound,\n} from 'lucide-react'", "  UserRound,\n  Users,\n} from 'lucide-react'")
old3 = """        {screen === 'summary' && (
          <SummaryView
            history={history}
            period={period}
            monthOffset={monthOffset}
            onPeriodChange={handlePeriodChange}
            onNavigate={navigate}
          />
        )}"""
new3 = """        {screen === 'group' && (
          <GroupView user={session.user} userId={userId} />
        )}

        {screen === 'summary' && (
          <SummaryView
            history={history}
            period={period}
            monthOffset={monthOffset}
            onPeriodChange={handlePeriodChange}
            onNavigate={navigate}
          />
        )}"""
if "screen === 'group'" not in s:
    if old3 not in s:
        print('screen not found')
    else:
        s = s.replace(old3, new3)
Path('src/App.jsx').write_text(s, encoding='utf-8')
print('ok')
print('has group nav', "id: 'group'" in s)
print('has group screen', "screen === 'group'" in s)
