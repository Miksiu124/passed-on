// Walks through the whole app in a browser: make a tag, sew a patch by hand, read, picture, report, keep, end.
// Usage: node scripts/check-pages.mjs http://localhost:5173 [folder for screenshots]   (needs Playwright)
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
const [, , base, shots] = process.argv
let failed = 0
const check = (name, ok) => { console.log(ok ? 'ok  ' : 'FAIL', name); if (!ok) failed++ }
const browser = await chromium.launch()
for (const [size, options] of Object.entries({ desktop: { viewport: { width: 1280, height: 860 } }, phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } })) {
  const context = await browser.newContext({ ...options, acceptDownloads: true }), page = await context.newPage(), errors = []
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()))
  const shot = async (name, fullPage = true) => shots && page.screenshot({ path: `${shots}/${size}-${name}.png`, fullPage })
  const fits = async name => check(`${size}: ${name} has no sideways scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.goto(base); await page.waitForTimeout(500); await shot('home'); await fits('home')
  await page.goto(`${base}/t/oldguitar`); await page.getByText('Room 12, music school').waitFor(); await shot('guitar'); await fits('story')
  await page.goto(base)
  await page.getByLabel('What is it?').fill('Grandad’s bread knife'); await page.getByText('a cup or pot').click(); await page.getByLabel('tomato', { exact: true }).check({ force: true })
  await page.getByLabel('A wish for it').fill('Bake one loaf before you pass it on'); await page.getByRole('button', { name: 'Make the tag' }).click()
  await page.getByRole('heading', { name: 'The tag is ready' }).waitFor(); await shot('tag'); await fits('tag')
  const code = page.url().split('/').pop(), keep = await page.getByLabel('Keeper link').inputValue()
  check(`${size}: keeper link carries the key after the #`, new RegExp(`/keep/${code}#[0-9a-f]{64}$`).test(keep))
  await page.getByRole('link', { name: 'Write the first stop' }).click()
  await page.locator('.pad').waitFor(); await page.getByLabel('mustard', { exact: true }).check({ force: true }); await page.getByLabel('plain', { exact: true }).check({ force: true })
  const b = await page.locator('.pad').boundingBox(), at = (x, y) => [b.x + b.width * x, b.y + b.height * y]
  await page.getByRole('button', { name: 'tomato thread' }).click()
  await page.locator('.pad').scrollIntoViewIfNeeded()
  const b2 = await page.locator('.pad').boundingBox(); Object.assign(b, b2)
  await page.mouse.move(...at(.2, .7)); await page.mouse.down(); for (let i = 1; i <= 24; i++) await page.mouse.move(...at(.2 + i * .025, .7 - Math.sin(i / 24 * Math.PI) * .45)); await page.mouse.up()
  check(`${size}: drawing leaves a line`, await page.locator('.pad polyline').count() === 1)
  await page.getByLabel('Your first name').fill('Ada'); await page.getByLabel('Town').fill('Leeds'); await page.getByLabel('Year you got it').fill('1987')
  await page.getByLabel('What happened').fill('write to me@home.example'); await page.getByRole('button', { name: 'Sew it on' }).click()
  await page.getByRole('alert').waitFor(); check(`${size}: contact details are refused in plain words`, /e-mail/.test(await page.getByRole('alert').innerText()))
  await page.getByLabel('What happened').fill('It cut every sandwich I took to school. <b>Sharp</b> & still going.'); await shot('sew'); await fits('sewing'); await page.getByRole('button', { name: 'Sew it on' }).click()
  await page.getByRole('heading', { name: 'Ada' }).waitFor(); await page.waitForTimeout(1700); await shot('story')
  check(`${size}: text is shown as text`, await page.getByText('<b>Sharp</b> &').count() === 1)
  check(`${size}: the patch is on the thing and in the list`, await page.locator('.thing polyline').count() === 1 && await page.locator('.thread polyline').count() === 1)
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save as a picture' }).click()])
  check(`${size}: picture saved`, file.suggestedFilename() === 'grandad-s-bread-knife.png'); if (shots) await file.saveAs(`${shots}/${size}-picture.png`)
  const other = await (await browser.newContext(options)).newPage(); await other.goto(`${base}/t/${code}`); await other.getByRole('button', { name: 'Report the stop by Ada' }).click(); await other.getByText('Thank you. The stop is reported').waitFor()
  check(`${size}: a visitor sees no take-back button`, await other.getByText('Take my stop back').count() === 0)
  await page.goto(keep); await page.getByText('reported 1 time').waitFor(); await page.getByRole('button', { name: 'Hide' }).click(); await page.getByRole('button', { name: 'Show it again' }).waitFor(); await shot('keeper'); await fits('keeper')
  await other.reload(); await other.getByText('Nobody has written yet').waitFor(); check(`${size}: a hidden stop is gone for visitors`, true)
  await page.getByRole('button', { name: 'End the story…' }).click(); await page.getByRole('button', { name: 'Yes, remove all of it' }).click(); await page.getByRole('heading', { name: 'Give a thing its life story' }).waitFor()
  await other.reload(); await other.getByText('No tag has this code').waitFor(); check(`${size}: an ended story is gone`, true)
  check(`${size}: no errors in the console ${errors.join(' | ')}`, !errors.filter(e => !/400/.test(e)).length)
}
await browser.close(); console.log(failed ? `${failed} failed` : 'all good'); process.exitCode = failed ? 1 : 0
