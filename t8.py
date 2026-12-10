from pathlib import Path
s = Path('src/App.jsx').read_text(encoding='utf-8')
old = """      case 'summary':
        return (
          <SummaryView
            history={history}
            period={period}
            monthOffset={monthOffset}
            onPeriodChange={handlePeriodChange}
            onNavigate={setView}
          />
        )"""
new = """      case 'group':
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
        )"""
assert old in s
Path('src/App.jsx').write_text(s.replace(old, new), encoding='utf-8')
print('ok')
