from pathlib import Path
s = Path('src/components/Dashboard.jsx').read_text(encoding='utf-8')
idx = s.find('Esta semana')
print(s[idx-60:idx+260])
