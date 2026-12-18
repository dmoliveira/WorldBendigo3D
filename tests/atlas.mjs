import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const base = process.env.BASE_URL || 'http://127.0.0.1:4173/WorldBendigo3D/'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  // Capture the original camera, without changing the reference viewer on disk.
  await page.route('**/src/view.js', async route => {
    const response = await route.fetch()
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.atlasCamera = cam' })
  })
  await page.goto(base + 'atlas/')
  await page.waitForFunction(() => window.atlasCamera)
  const poses = await page.evaluate(() => {
    const selector = document.getElementById('site')
    const capture = () => [...atlasCamera.position, ...atlasCamera.quaternion].map(n => +n.toFixed(6))
    return Object.fromEntries([...selector.options].map(({ value }) => {
      selector.value = value
      selector.dispatchEvent(new Event('change'))
      const aerial = capture()
      document.getElementById('street').click()
      return [value, { aerial, foot: capture() }]
    }))
  })
  assert.equal(Object.keys(poses).length, 44)
  const fixture = 'tests/atlas-poses.json'
  if (process.argv.includes('--record')) await writeFile(fixture, JSON.stringify(poses, null, 1) + '\n')
  assert.deepEqual(poses, JSON.parse(await readFile(fixture, 'utf8')))
  await mkdir('captures', { recursive: true })
  await page.selectOption('#site', 'w179588234')
  await page.screenshot({ path: 'captures/atlas.png' })
  assert.deepEqual(errors, [])
  console.log('44 aerial and street poses verified')
} finally {
  await browser.close()
}
