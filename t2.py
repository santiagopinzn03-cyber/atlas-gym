from pathlib import Path
s = Path('src/App.jsx').read_text(encoding='utf-8')
i = s.find("{screen === 'dashboard'")
print(i)
print(s[i:i+1400])
