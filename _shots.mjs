import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const OUT = 'C:/Users/pinzo/AppData/Local/Temp/opencode/atlas-shots'
fs.mkdirSync(OUT, { recursive: true })

const PROJECT_REF = 'tukbdwtagaznsyjrricp'
const USER_ID = '7f3e2a10-4c9b-4c1a-9d55-1a2b3c4d5e6f'

function mulberry32(a) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(20261209)

const EX = [
  ['press-banca', 'Press banca', 'pecho', 82.5],
  ['sentadilla', 'Sentadilla', 'piernas', 110],
  ['peso-muerto', 'Peso muerto', 'piernas', 130],
  ['dominadas', 'Dominadas', 'espalda', 20],
  ['press-militar', 'Press militar', 'hombros', 52.5],
  ['remo-barra', 'Remo con barra', 'espalda', 70],
  ['curl-biceps', 'Curl de bíceps', 'brazos', 32.5],
  ['jalon', 'Jalón abierto', 'espalda', 65],
  ['zancadas', 'Zancadas', 'piernas', 40],
  ['aperturas', 'Aperturas', 'pecho', 22.5],
]

const sets = []
let id = 1
const now = new Date('2026-12-09T18:30:00')

function isoAt(daysAgo, hour, minute) {
  const d = new Date(now)
  d.setDate(d.getDate() - daysAgo)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

// Three weeks of training. Current week: Mon 7, Tue 8, Wed 9 (today) -> streak 3.
const plan = [
  // daysAgo: [exercises]
  [0, ['press-banca', 'aperturas', 'press-militar']],
  [1, ['sentadilla', 'peso-muerto', 'zancadas']],
  [2, ['dominadas', 'remo-barra', 'jalon', 'curl-biceps']],
  [4, ['press-banca', 'press-militar', 'curl-biceps']],
  [5, ['sentadilla', 'peso-muerto']],
  [6, ['dominadas', 'remo-barra']],
  [8, ['press-banca', 'aperturas']],
  [9, ['sentadilla', 'zancadas']],
  [10, ['peso-muerto', 'jalon', 'curl-biceps']],
  [12, ['press-militar', 'remo-barra']],
  [13, ['press-banca', 'sentadilla']],
  [15, ['dominadas', 'peso-muerto']],
  [16, ['press-banca', 'press-militar']],
  [18, ['sentadilla', 'jalon']],
]

for (const [daysAgo, ids] of plan) {
  let minute = 2
  let hour = 18
  for (const exerciseId of ids) {
    const [eid, name, group, base] = EX.find((e) => e[0] === exerciseId)
    const weekDrop = Math.min(Math.floor(daysAgo / 7), 2) * 2.5
    const weight = Math.round((base - weekDrop + (rand() - 0.5) * 2.5) * 2) / 2
    const repsBase = eid === 'dominadas' ? 8 : 8
    for (let s = 0; s < 3; s += 1) {
      sets.push({
        id: `set-${id++}`,
        usuario_id: USER_ID,
        ejercicio_id: eid,
        nombre_ejercicio: name,
        grupo_muscular: group,
        peso_kg: weight,
        repeticiones: repsBase - Math.floor(s / 2) - (rand() < 0.15 ? 1 : 0),
        creado_en: isoAt(daysAgo, hour, minute + s * 4),
      })
    }
    hour += 1
  }
}
// Sort newest first, like the query
sets.sort((a, b) => new Date(b.creado_en) - new Date(a.creado_en))

const notes = [
  {
    id: 'note-1',
    user_id: USER_ID,
    ejercicio_id: 'press-banca',
    nombre_ejercicio: 'Press banca',
    content: 'Agarre un poco más ancho, codos a 45°. La última serie salió limpia.',
    creado_en: isoAt(0, 18, 22),
  },
  {
    id: 'note-2',
    user_id: USER_ID,
    ejercicio_id: 'sentadilla',
    nombre_ejercicio: 'Sentadilla',
    content: 'Bajar hasta paralelo, sin rebote. Subida controlada.',
    creado_en: isoAt(1, 18, 10),
  },
  {
    id: 'note-3',
    user_id: USER_ID,
    ejercicio_id: 'peso-muerto',
    nombre_ejercicio: 'Peso muerto',
    content: 'Barra pegada a la espinilla. Última repetición con pausa abajo.',
    creado_en: isoAt(1, 19, 5),
  },
]

const session = {
  access_token: 'mock-access-token',
  token_type: 'bearer',
  expires_in: 999999,
  expires_at: Math.floor(Date.now() / 1000) + 999999,
  refresh_token: 'mock-refresh-token',
  user: {
    id: USER_ID,
    aud: 'authenticated',
    role: 'authenticated',
    email: 'damir@atlasgym.app',
    email_confirmed_at: '2026-01-10T10:00:00Z',
    created_at: '2026-01-10T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: { full_name: 'Damir Sokolovsky', display_name: 'Damir' },
  },
}

const browser = await chromium.launch()

async function makeContext({ authed, viewport }) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, locale: 'es-ES' })
  if (authed) {
    await context.addInitScript(
      ([key, value]) => {
        localStorage.setItem(key, value)
      },
      [`sb-${PROJECT_REF}-auth-token`, JSON.stringify(session)],
    )
    await context.route('**/rest/v1/**', async (route) => {
      const url = route.request().url()
      let body = []
      if (url.includes('series_registro')) body = sets
      else if (url.includes('ejercicios_personalizados')) body = []
      else if (url.includes('notas_entrenamiento')) body = notes
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(body),
      })
    })
  }
  return context
}

async function shoot(page, name, { fullPage = true } = {}) {
  await page.waitForTimeout(900)
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage })
  console.log('saved', name)
}

// ---------- Logged out: login screen ----------
{
  const context = await makeContext({ authed: false, viewport: { width: 1440, height: 1000 } })
  const page = await context.newPage()
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
  await shoot(page, 'login-desktop')
  await page.setViewportSize({ width: 390, height: 844 })
  await shoot(page, 'login-mobile')
  await context.close()
}

// ---------- Logged in: app screens ----------
{
  const context = await makeContext({ authed: true, viewport: { width: 1440, height: 1000 } })
  const page = await context.newPage()
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1200)

  await shoot(page, 'dashboard-desktop')
  await page.screenshot({ path: path.join(OUT, 'dashboard-fold.png'), fullPage: false })

  const nav = async (label) => {
    await page.locator('aside nav button', { hasText: label }).click()
    await page.waitForTimeout(800)
  }

  await nav('Entrenar')
  await shoot(page, 'workout-desktop')
  await page.screenshot({ path: path.join(OUT, 'workout-fold.png'), fullPage: false })

  await nav('Historial')
  await shoot(page, 'history-desktop')

  await nav('Progreso')
  await shoot(page, 'progress-desktop')
  await page.screenshot({ path: path.join(OUT, 'progress-fold.png'), fullPage: false })

  await nav('Resumen')
  await shoot(page, 'summary-desktop')
  await page.screenshot({ path: path.join(OUT, 'summary-fold.png'), fullPage: false })

  // Mobile dashboard
  await nav('Inicio')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(700)
  await shoot(page, 'dashboard-mobile')
  await page.screenshot({ path: path.join(OUT, 'dashboard-mobile-fold.png'), fullPage: false })
  await context.close()
}

await browser.close()
console.log('done')
