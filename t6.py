from pathlib import Path
s = Path('src/App.jsx').read_text(encoding='utf-8')

# add group case before default/summary handling by looking for ProgressView block and SummaryView/HistoryView pattern
old = """        {view === 'progress' && (
          <ProgressView
            history={history}
            period={period}
            monthOffset={monthOffset}
            onPeriodChange={handlePeriodChange}
          />
        )}"""
if old in s:
    new = old + """

        {view === 'group' && (
          <GroupView user={session.user} userId={userId} />
        )}"""
    s = s.replace(old, new)
    Path('src/App.jsx').write_text(s, encoding='utf-8')
    print('ok')
else:
    print('not found')
    # debug
    i = s.find("view === 'progress'")
    print(i)
    print(s[i:i+300])
