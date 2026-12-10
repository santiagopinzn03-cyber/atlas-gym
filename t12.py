from pathlib import Path
s = Path('src/components/SummaryView.jsx').read_text(encoding='utf-8')
s = s.replace("""        <button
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
        </button>""",
"""        <button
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
        </button>""")
Path('src/components/SummaryView.jsx').write_text(s, encoding='utf-8')
print('ok', "handleCopy" in s)
