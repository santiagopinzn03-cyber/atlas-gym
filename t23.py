from pathlib import Path
s = Path('src/components/Dashboard.jsx').read_text(encoding='utf-8')

old = """      <section className="panel rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[15px] font-semibold text-[#f5f3ef]">Esta semana</h2>
            <p className="mt-1 text-[12px] text-[#7a7672]">Volumen por d�a. Objetivo de referencia: 8.000 kg.</p>
          </div>
          <div className="flex items-center gap-2 text-[12px] text-[#8a8682]">
            <Flame className="h-4 w-4 text-[#b8d96a]" aria-hidden="true" />
            <span className="num">{stats.streak}</span> {stats.streak === 1 ? 'd�a seguido' : 'd�as seguidos'}
          </div>
        </div>"""
# The file may have different mojibake/encoding; use a more flexible anchor
if old not in s:
    # try to locate by "Esta semana"
    idx = s.find('Esta semana')
    print('idx', idx)
    print('NOT FOUND exact')
    raise SystemExit(1)
