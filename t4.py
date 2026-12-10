from pathlib import Path
s = Path('src/App.jsx').read_text(encoding='utf-8')
# find where views are rendered
needle = "view === 'dashboard'"
i = s.find(needle)
if i == -1:
    needle = 'view === "dashboard"'
    i = s.find(needle)
print('idx', i)
print(s[i:i+1800])
