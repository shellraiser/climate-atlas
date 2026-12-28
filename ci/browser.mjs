import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {chromium} from 'playwright'

const origin = 'https://atlas.test'
const assets = readdirSync('public')
const browser = await chromium.launch({channel: 'chromium'})

async function check(width, height, touch) {
  const page = await browser.newPage({
    viewport: {width, height}, hasTouch: touch, isMobile: touch,
    reducedMotion: 'reduce', serviceWorkers: 'block'
  })
  page.setDefaultTimeout(12000)
  await page.clock.setFixedTime(new Date('2026-12-28T12:00:00Z'))
  const errors = [], seen = new Set()
  const tiles = new Set(['basemap.nationalmap.gov', 'tiles.maps.eox.at', 's3.amazonaws.com'])
  const png = Buffer.from(await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = 'rgb(128, 1, 0)' // Terrarium height 1 m
    ctx.fillRect(0, 0, 256, 256)
    return canvas.toDataURL().split(',')[1]
  }), 'base64')
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => {
    if (msg.location().url.startsWith('https://climate-api.open-meteo.com/') &&
        msg.text().startsWith('Failed to load resource: the server responded with a status of 429')) return
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    const headers = {'access-control-allow-origin': '*'}
    if (url.origin === origin) {
      const name = url.pathname.slice(1) || 'index.html'
      if (assets.includes(name)) {
        seen.add(name)
        return route.fulfill({path: 'public/' + name,
          ...(name.endsWith('.mjs') ? {contentType: 'text/javascript'} : {})})
      }
    }
    if (tiles.has(url.hostname)) return route.fulfill({headers, body: png, contentType: 'image/png'})
    if (url.hostname === 'photon.komoot.io') {
      const query = url.searchParams.get('q')
      if (query === 'Broken') return route.fulfill({headers, body: 'invalid JSON'})
      const features = query === 'Atlas' ? [{
        properties: {name: 'Atlas'}, geometry: {coordinates: [12, 43]}
      }] : []
      return route.fulfill({headers, json: {features}})
    }
    if (url.hostname === 'climate-api.open-meteo.com') {
      if (seen.has('incomplete')) {
        seen.add('429')
        return route.fulfill({headers, status: 429, json: {error: true}})
      }
      seen.add('incomplete')
      return route.fulfill({headers, json: {daily: {}}})
    }
    errors.push('Unexpected request: ' + url.origin + url.pathname)
    return route.abort()
  })

  const at = selector => page.locator(selector)
  const press = selector => touch ? at(selector).tap() : at(selector).click()
  const shows = (selector, text) => at(selector).filter({hasText: text}).waitFor()
  async function search(q) {
    await at('#query').fill(q)
    await press('#search button')
  }
  try {
    await page.goto(origin)
    assert.match(await page.title(), /Climate Atlas/)
    await at('#query').waitFor()
    if (!touch) await shows('h1', 'Climate Atlas')
    await at('#water').waitFor()
    const credit = page.locator('footer').getByText('Created by shellraiser · GitHub', {exact: true})
    assert.equal((await at('body').textContent()).match(/Created by shellraiser/g)?.length, 1)
    assert.equal(await credit.count(), 1)
    const link = page.getByRole('link', {name: 'Climate Atlas on GitHub', exact: true})
    assert.equal(await link.textContent(), 'GitHub')
    assert.equal(await link.getAttribute('href'), 'https://github.com/shellraiser/climate-atlas')
    assert.equal(await link.getAttribute('target'), '_blank')
    assert.equal(await link.getAttribute('rel'), 'noopener noreferrer')
    await link.focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    assert(await link.evaluate(a => a === document.activeElement))
    await credit.scrollIntoViewIfNeeded()
    assert(await credit.evaluate(p => {
      const text = document.createRange()
      text.selectNodeContents(p)
      const r = text.getBoundingClientRect()
      const a = p.querySelector('a').getBoundingClientRect()
      return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight &&
        document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2) === p.querySelector('a')
    }), 'Credit clipped or obscured')
    await page.evaluate(() => scrollTo(0, 0))
    await shows('#coastKey', 'New coast')
    await press('#rank')
    const first = at('#ranking section > button').first()
    await first.waitFor()
    assert.match(await first.textContent(), /^1 of 281 · .*United States of America/)
    assert.equal(await at('#country').inputValue(), 'United States of America')
    await at('#country').selectOption('Canada')
    assert.match(await first.textContent(), /^1 of \d+ · .*Canada/)
    await press('#close')
    await press('#risk')
    await shows('#riskBody', '2 distinct tracks in this box')
    await at('#amoc').selectOption('weak')
    await shows('#heatFlow', 'Less heat moves north')
    await at('#amoc').selectOption('off')
    await shows('#heatFlow', 'Much less heat moves north')
    await shows('#riskBody', 'CESM model years 2400–2499')
    await press('#riskReset')
    assert.equal(await at('#amoc').inputValue(), 'base')
    await press('#close')
    await page.waitForFunction(() => {
      const c = document.querySelector('#base')
      return c.width > 100 && c.height > 100 &&
        c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3] > 0
    })
    const shaded = () => at('#water').evaluate(c => {
      const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
      for (let i = 3; i < data.length; i += 4) if (data[i]) return true
      return false
    })
    await press('#worldIce')
    assert(await shaded())
    await press('#baseline')
    assert.equal(await shaded(), false)
    await press('#baseline')
    const zoom = await at('#scale').textContent()
    await press('#plus')
    await page.waitForFunction(old => parseFloat(document.querySelector('#scale').textContent.slice(1)) >
      parseFloat(old.slice(1)), zoom)
    assert(await shaded())
    await press('#tint')
    assert.equal(await at('#water').evaluate(c => getComputedStyle(c).opacity), '0')
    await press('#tint')
    await at('#water').press('Enter')
    await shows('#place', 'Map pin')
    await shows('#ground', '1.0 m')
    assert(await shaded())
    await at('#water').press('-')
    await shows('#scale', /^Z13$/)
    await shows('#ground', '1.0 m')
    assert(await shaded())
    await press('#close')
    await press('#baseline')
    await at('#query').focus()
    await press('#places button:first-child')
    await shows('#place', 'Liberty Island')
    await shows('#gauge', /The Battery.*4\.72 mm/)
    await shows('#status', 'Saved sample')
    assert.equal(await at('#signals article b').count(), 5)
    assert.doesNotMatch(await at('#signals').textContent(), /Unknown/)
    await search('99, 199')
    await shows('#matches', 'Use latitude')
    await search('Nowhere')
    await shows('#matches', 'No matches')
    await search('Broken')
    await shows('#matches', 'Search unavailable')
    await search('Atlas')
    await press('#matches button')
    await shows('#place', 'Atlas')
    await shows('#coords', '43.00000, 12.00000')
    await shows('#ground', '1.0 m')
    assert.doesNotMatch(await at('#grid').textContent(), /missing|gaps/)
    const before = await at('#level').textContent()
    await at('#path').press('ArrowRight')
    assert.notEqual(await at('#level').textContent(), before)
    await press('#custom')
    await shows('#note', '2,000 years')
    await at('#manual').press('Home')
    await press('#more')
    await shows('#level', '+0.10 m')
    await at('#surge').press('End')
    await shows('#level', '+12.10 m')
    assert.equal(await at('#worldLevel').textContent(), '+0.10 m')
    assert.equal(await shaded(), false, 'Pin surge must not shade the map')
    await press('#years button[value="0"]')
    assert.equal(await at('#surge').inputValue(), '0')
    await press('#load')
    await shows('#status', 'No complete grid')
    assert(await at('#load').isEnabled())
    assert(seen.has('incomplete'))
    await press('#load')
    await shows('#status', 'No complete grid')
    assert(seen.has('429'))
    await press('#fitStatus button')
    await shows('#fitStatus', 'Grid request limit reached')
    await search('39.95258, -75.16358')
    await shows('#fitStatus strong', '/ 100')
    const score = await at('#fitStatus strong').textContent()
    assert.equal(score, '32.5 / 100')
    assert.equal(await at('#outlook > div').count(), 4)
    for (const [i, n] of [5, 10, 15, 20].entries()) {
      const row = at('#outlook > div').nth(i)
      assert.match(await row.innerText(), new RegExp(n + ' years · ' + (2026 + n)))
      assert.equal(await row.locator('b').innerText(), await at('.checkpoint h3 b').nth(i).innerText())
      await shows('#timeline .checkpoint h3', '+' + n + ' years · ' + (2026 + n) + ' · ')
    }
    await press('#limits summary')
    const heat = at('#fields input').first()
    await heat.fill('')
    assert.equal(await at('#timeline').textContent(), '')
    await heat.fill('50')
    assert.notEqual(await at('#fitStatus strong').textContent(), score)
    await search('39.96, -75.17')
    await shows('#fitStatus', 'Grid request limit reached')
    assert.doesNotMatch(await at('#fitStatus').textContent(), /100/)
    assert.equal(await at('#timeline').textContent(), '')
    console.log('Country, four horizons, limits and 429 on new pin passed')
    await page.getByRole('button', {name: 'Stop auto-load'}).click()
    await press('#rank')
    assert.equal(await at('#country').inputValue(), 'Canada')
    await press('#reference button:first-child')
    await shows('#place', 'Home pin')
    await press('#fitHome button:first-of-type')
    await shows('#fitHome', 'Set as home')
    assert.deepEqual(assets.filter(name => !seen.has(name)), [], 'Unrequested assets')
    assert.deepEqual(errors, [])
    console.log(width, touch ? 'touch' : 'desktop', 'globe, shading, surge, rankings, AMOC', 'passed')
  } finally {
    await page.close()
  }
}

try {
  await check(1280, 900, false)
  await check(320, 680, true)
} finally {
  await browser.close()
}
