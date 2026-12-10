const fs = require('fs');
let s = fs.readFileSync('src/App.jsx', 'utf8');
s = s.replace("  Trophy,\n  UserRound,\n} from 'lucide-react'", "  Trophy,\n  UserRound,\n  Users,\n} from 'lucide-react'");
s = s.replace("import WorkoutView from './components/WorkoutView'", "import WorkoutView from './components/WorkoutView'\nimport GroupView from './components/GroupView'");
s = s.replace("  { id: 'workout', label: 'Entrenar', icon: Dumbbell },\n  { id: 'history', label: 'Historial', icon: History },", "  { id: 'workout', label: 'Entrenar', icon: Dumbbell },\n  { id: 'group', label: 'Grupo', icon: Users },\n  { id: 'history', label: 'Historial', icon: History },");
const old = `        {screen === 'summary' && (
          <SummaryView
            history={history}
            period={period}
            monthOffset={monthOffset}
            onPeriodChange={handlePeriodChange}
            onNavigate={navigate}
          />
        )}`;
const neu = `        {screen === 'group' && (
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
        )}`;
if (!s.includes(old)) throw new Error('not found');
s = s.replace(old, neu);
fs.writeFileSync('src/App.jsx', s, 'utf8');
console.log('ok');
