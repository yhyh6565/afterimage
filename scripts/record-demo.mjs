import { chromium } from 'playwright'
import { mkdir, rename } from 'node:fs/promises'
import path from 'node:path'

const url = process.env.AFTERIMAGE_URL || 'https://yhyh6565.github.io/afterimage/'
const outDir = path.resolve(process.env.AFTERIMAGE_VIDEO_DIR || process.env.KIROCREW_SCRATCH || 'docs/submission/video')
await mkdir(outDir, { recursive: true })

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'],
})
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: outDir, size: { width: 1440, height: 900 } },
  acceptDownloads: true,
})
const page = await context.newPage()

await page.goto(url, { waitUntil: 'networkidle' })
await page.waitForTimeout(1800)
await page.getByRole('button', { name: 'Try the demo' }).click()
await page.locator('.result-summary h1').waitFor({ timeout: 120_000 })
await page.waitForTimeout(1800)
await page.locator('.results-layout').scrollIntoViewIfNeeded()
await page.waitForTimeout(900)

const blur = page.getByRole('button', { name: 'Blur this area' }).first()
if (await blur.isVisible()) {
  await blur.click()
  await page.waitForTimeout(900)
}
await page.getByRole('button', { name: 'Cover all traces with solid color' }).click()
await page.waitForTimeout(1200)

await page.getByRole('button', { name: 'Re-scan the image' }).click()
await page.locator('.result-summary h1').waitFor({ state: 'visible', timeout: 120_000 })
await page.waitForTimeout(1200)

const download = page.waitForEvent('download')
await page.getByRole('button', { name: 'Download a safe PNG copy' }).click()
await download
await page.getByText('Safe copy downloaded. The original picture is unchanged.', { exact: true }).waitFor()
await page.waitForTimeout(1800)

const video = page.video()
await page.close()
await context.close()
const rawPath = await video.path()
const finalPath = path.join(outDir, 'afterimage-demo.webm')
await rename(rawPath, finalPath)
await browser.close()
console.log(finalPath)
