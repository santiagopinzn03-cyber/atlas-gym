from pathlib import Path
s = Path('src/App.jsx').read_text(encoding='utf-8')
idx = s.find("screen === 'summary'")
print(idx)
print(s[idx:idx+260])
