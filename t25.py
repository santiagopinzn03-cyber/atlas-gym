from pathlib import Path
s = Path('src/components/Dashboard.jsx').read_text(encoding='utf-8')

anchor = """      <section className="panel rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[15px] font-semibold text-[#f5f3ef]">Esta semana</h2>"""
idx = s.find(anchor)
if idx == -1:
    # fallback: find the Esta semana heading line
    marker = '            <h2 className="font-display text-[15px] font-semibold text-[#f5f3ef]">Esta semana</h2>'
    idx2 = s.find(marker)
    if idx2 == -1:
        print('NOT FOUND')
        raise SystemExit(1)
    # back up to section start
    idx = s.rfind('<section className="panel rounded-2xl p-5 sm:p-6">', 0, idx2)
    if idx == -1:
        print('NOT FOUND SEC')
        raise SystemExit(1)

block = r"""      <section className="panel rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#8a8682]" aria-hidden="true" />
              <h2 className="font-display text-[15px] font-semibold text-[#f5f3ef]">Recordatorios</h2>
            </div>
            <p className="mt-1 text-[12px] leading-relaxed text-[#7a7672]">
              Aviso diario opcional para registrar tu sesión. Sin servidor push: funciona cuando Atlas está abierto (o al abrirlo).
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={remindersEnabled}
            onClick={handleToggleReminders}
            className={`inline-flex w-fit items-center gap-2 rounded-lg border px-3 py-2 text-[12px] font-medium transition-colors ${
              remindersEnabled
                ? 'border-[#b8d96a]/30 bg-[#1f2418] text-[#d6e2bc]'
                : 'border-[#f5f3ef]/12 bg-transparent text-[#a8a4a0] hover:bg-[#242220]'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${remindersEnabled ? 'bg-[#b8d96a]' : 'bg-[#6f6b67]'}`} aria-hidden="true" />
            {remindersEnabled ? 'Activados' : 'Desactivados'}
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-[180px_1fr] sm:items-end">
          <label className="block">
            <span className="mb-1.5 block text-[12px] font-medium text-[#b8b4b0]">Hora preferida</span>
            <input
              type="time"
              value={reminderTime}
              onChange={(e) => onChangeReminderPrefs({ time: e.target.value || '18:00' })}
              className="w-full rounded-lg border border-[#f5f3ef]/12 bg-[#141312] px-3 py-2.5 text-[13px] text-[#f5f3ef] outline-none transition-colors focus:border-[#b8d96a]/60"
            />
          </label>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[12px] text-[#8a8682]">
                Permiso del navegador: <span className="text-[#d6d2cd]">{notificationPermissionLabel}</span>
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#6f6b67]">
                {notificationPermission === 'denied'
                  ? 'Está bloqueado. Habilítalo en la configuración del sitio del navegador.'
                  : notificationPermission === 'unsupported'
                    ? 'Este navegador no soporta notificaciones.'
                    : loggedToday
                      ? 'Hoy ya registraste una sesión; no se enviará el recordatorio.'
                      : 'Si pasa la hora y no hay registro hoy, Atlas te lo recordará.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleTest}
              disabled={requestingPermission || notificationPermission === 'unsupported'}
              className="inline-flex w-fit items-center gap-2 rounded-lg border border-[#f5f3ef]/12 bg-transparent px-3 py-2 text-[12px] font-medium text-[#d6d2cd] transition-colors hover:bg-[#242220] disabled:opacity-50"
            >
              {requestingPermission ? 'Enviando...' : 'Enviar prueba'}
            </button>
          </div>
        </div>

        {testFeedback && (
          <p className="mt-4 text-[12px] text-[#b8d96a]">{testFeedback}</p>
        )}
      </section>

"""
s = s[:idx] + block + s[idx:]
Path('src/components/Dashboard.jsx').write_text(s, encoding='utf-8')
print('ok')
