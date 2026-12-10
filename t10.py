from pathlib import Path
s = Path('src/components/SummaryView.jsx').read_text(encoding='utf-8')
old = """  async function handleShare() {
    const text = `Atlas · ${getPeriodTitle(period)}: ${formatKg(data.tonnage)} kg en ${data.sessions} sesiones, ${data.sets} series. Racha: ${data.streak} días.`

    try {
      if (navigator.share) {
        await navigator.share({ title: 'Resumen de Atlas', text, url: window.location.href })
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
  }"""
new = """  async function handleShare() {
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
  }"""
if old not in s:
    print('NOT FOUND')
    raise SystemExit(1)
s = s.replace(old, new)
# change the bottom button to copy/share plain text
oldb = """        <button
          type="button"
          onClick={handleShare}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-[#f5f3ef]/10 bg-transparent px-5 py-3.5 text-[13px] font-medium text-[#d6d2cd] transition-colors hover:bg-[#1d1b1a]"
        >
          {toast ? (
            <>
              <Check className="h-4 w-4 text-[#b8d96a]" aria-hidden="true" />
              {toast}
            </>
          ) : (
            <>
              <Share2 className="h-4 w-4" aria-hidden="true" />
              Compartir resumen
            </>
          )}
        </button>"""
newb = """        <button
          type="button"
          onClick={handleCopy}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-[#f5f3ef]/10 bg-transparent px-5 py-3.5 text-[13px] font-medium text-[#d6d2cd] transition-colors hover:bg-[#1d1b1a]"
        >
          {toast ? (
            <>
              <Check className="h-4 w-4 text-[#b8d96a]" aria-hidden="true" />
              {toast}
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" aria-hidden="true" />
              Copiar resumen
            </>
          )}
        </button>"""
if oldb not in s:
    print('NOT FOUND B')
    raise SystemExit(1)
Path('src/components/SummaryView.jsx').write_text(s.replace(oldb,newb), encoding='utf-8')
print('ok')
