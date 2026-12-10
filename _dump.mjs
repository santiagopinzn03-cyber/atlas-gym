import { chromium } from 'playwright'

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'es-ES' })
const page = await context.newPage()
await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
await page.waitForTimeout(1200)
console.log(await page.locator('body').innerText())
console.log('---STYLES---')
console.log(await page.evaluate(() => {
  const body = getComputedStyle(document.body)
  const h1 = document.querySelector('h1')
  return {
    bodyBg: body.backgroundColor,
    bodyFont: body.fontFamily,
    h1: h1?.textContent,
    h1Style: h1 ? { font: getComputedStyle(h1).fontFamily, size: getComputedStyle(h1).fontSize, weight: getComputedStyle(h1).fontWeight } : null,
  }
}))
await browser.close()
