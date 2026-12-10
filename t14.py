from pathlib import Path
p = Path('src/lib/atlasData.js')
s = p.read_text(encoding='utf-8')
if 'export function formatRelativeDate' in s:
    print('already')
else:
    old = "export function formatMonthLabel(value) {"
    # insert before formatMonthLabel? Or just before buildShareReport.
    marker = "export function buildShareReport({ name, periodLabel, sets }) {"
    fn = r"""
export function formatRelativeDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const diffDays = Math.round((startOfToday - startOfDate) / 86400000)
  if (diffDays === 0) return 'Hoy'
  if (diffDays === 1) return 'Ayer'
  if (diffDays > 1 && diffDays < 7) return `Hace ${diffDays} días`
  return formatShortDate(date)
}
"""
    assert marker in s
    s = s.replace(marker, fn + marker, 1)
    p.write_text(s, encoding='utf-8')
    print('ok')
