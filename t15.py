from pathlib import Path
s = Path('src/components/SummaryView.jsx').read_text(encoding='utf-8')
repls = [
    ("Fuerza Pura � En ${periodoRelato} mov� ${formatKg(data.tonnage)} kg en ${data.sessions} sesiones. Racha de ${data.streak} d�as. La fuerza se construye.",
     "Atlas · ${getPeriodTitle(period)}: ${formatKg(data.tonnage)} kg en ${data.sessions} sesiones, ${data.sets} series. Racha: ${data.streak} días."),
    ("title: 'Mi resumen en Atlas'", "title: 'Resumen de Atlas'"),
    ("'Resumen copiado al portapapeles'", "'Resumen copiado'"),
    ("'No se pudo compartir autom�ticamente'", "'No se pudo compartir'"),
    ("periodoTexto", "periodoTexto"),
]
for a,b in repls:
    s=s.replace(a,b)
# also fix any leftover mojibake in this file
s=s.replace('mov�','movió').replace('d�as','días').replace('autom�ticamente','automáticamente').replace('�','·')
Path('src/components/SummaryView.jsx').write_text(s, encoding='utf-8')
print('ok')
