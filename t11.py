from pathlib import Path
s = Path('src/components/SummaryView.jsx').read_text(encoding='utf-8')
old_start = "  async function handleShare() {"
old_end = "  return ("
i1 = s.find(old_start)
i2 = s.find(old_end, i1)
if i1 == -1 or i2 == -1:
    print('NOT FOUND', i1, i2)
    raise SystemExit(1)
new = r"""  async function handleShare() {
    const sets = getPeriodSets(history, period, monthOffset)
    const text = buildShareReport({
      name: 'mi entrenamiento',
      periodLabel: formatPeriodLabel(period, monthOffset),
      sets,
    })

    try {
      if (navigator.share) {
        await navigator.share({ title: 'Resumen de Atlas', text })
        return
      }
      await navigator.clipboard.writeText(text)
      setToast('Resumen copiado')
    } catch (error) {
      if (error?.name !== 'AbortError') {
        setToast('No se pudo compartir')
      }
    }
    window.setTimeout(() => setToast(''), 3000)
  }

  async function handleCopy() {
    const sets = getPeriodSets(history, period, monthOffset)
    const text = buildShareReport({
      name: 'mi entrenamiento',
      periodLabel: formatPeriodLabel(period, monthOffset),
      sets,
    })
    try {
      await navigator.clipboard.writeText(text)
      setToast('Resumen copiado')
    } catch {
      setToast('No se pudo copiar')
    }
    window.setTimeout(() => setToast(''), 3000)
  }

"""
s = s[:i1] + new + s[i2:]
Path('src/components/SummaryView.jsx').write_text(s, encoding='utf-8')
print('ok')
