from pathlib import Path
s = Path('src/App.jsx').read_text(encoding='utf-8')
# find where components are rendered
for name in ['Dashboard', 'WorkoutView', 'HistoryView', 'ProgressView', 'SummaryView', 'GroupView']:
    i = s.find('<'+name)
    print(name, i)
# show context around Dashboard render
i = s.find('<Dashboard')
print('---')
print(s[i-120:i+700])
