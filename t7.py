from pathlib import Path
s = Path('src/App.jsx').read_text(encoding='utf-8')
i = s.find("default:")
print(s[i-1200:i+400])
