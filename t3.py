from pathlib import Path
s = Path('src/App.jsx').read_text(encoding='utf-8')
# show nav and the area where screens are rendered
start = s.find("const NAV_ITEMS")
print(s[start:start+500])
print('---')
# find render area
for marker in ["screen === 'history'", "screen === 'progress'", "Resumen", "SummaryView", "HistoryView", "ProgressView"]:
    i = s.find(marker)
    if i != -1:
        print(marker, i)
