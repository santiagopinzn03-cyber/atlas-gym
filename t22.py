from pathlib import Path
s = Path('src/components/Dashboard.jsx').read_text(encoding='utf-8')

old = """      </section>

      {stats.lastSet && ("""
new = """      </section>

      {showReminderBanner && (
        <section className="panel rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 rounded-lg border border-[#f5f3ef]/10 bg-[#242220] p-2.5 text-[#b8d96a]">
                <Bell className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
              </div>
              <div>
                <p className="text-[14px] font-medium text-[#f5f3ef]">Aún no hay registro hoy</p>
                <p className="mt-1 text-[13px] leading-relaxed text-[#9a9692]">
                  Son más de las <span className="num text-[#d6d2cd]">{reminderTime}</span>. Si entrenaste, registra tus series para no perder el seguimiento.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                className="rounded-lg px-3 py-2 text-[12px] font-medium text-[#8a8682] transition-colors hover:bg-[#242220] hover:text-[#d6d2cd]"
              >
                Ahora no
              </button>
              <button
                type="button"
                onClick={() => onNavigate('workout')}
                className="rounded-lg bg-[#e6e2dd] px-4 py-2.5 text-[12px] font-semibold text-[#141312] transition-colors hover:bg-[#f5f3ef]"
              >
                Registrar sesión
              </button>
            </div>
          </div>
        </section>
      )}

      {stats.lastSet && ("""
if old not in s:
    print('NOT FOUND')
    raise SystemExit(1)
Path('src/components/Dashboard.jsx').write_text(s.replace(old, new), encoding='utf-8')
print('ok')
