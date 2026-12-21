// Exercise the built PWA with isolated, in-memory fixtures and blocked external requests.
// Run from the repository root with npm run test:mobile.
process.env.NODE_ENV = 'test'
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')

function browserPath() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH
  const preferred = chromium.executablePath()
  if (fs.existsSync(preferred)) return preferred
  const cache = path.dirname(path.dirname(path.dirname(preferred)))
  if (!fs.existsSync(cache)) return preferred
  const installed = fs.readdirSync(cache).filter(name => /^chromium-\d+$/.test(name)).sort().reverse()
  return installed.map(name => preferred.replace(/chromium-\d+/, name)).find(p => fs.existsSync(p)) || preferred
}
const http = require('node:http')
const express = require('../../backend/node_modules/express')
const { createApp } = require('../../backend/src/app.js')
const { initWebSocketHub } = require('../../backend/src/services/wsHub.js')
const { env } = require('../../backend/src/config/env.js')
const { resetLocalDemoState } = require('../../backend/src/services/store.js')

const btn = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' }).first()
const click = (page, name) => btn(page, name).click()
const txt = (page, text) => page.getByText(text, { exact: typeof text === 'string' }).first().waitFor()
const fill = (page, selector, value) => page.locator(selector).first().fill(value)
async function login(page, driver = false) {
  await fill(page, 'input[type=email]', driver ? 'marco.reyes@buktramco.ph' : 'alex.santos@passenger.ph')
  await fill(page, 'input[type=password]', 'buktramco2026')
  await click(page, driver ? 'Sign in as Driver' : 'Sign in')
  await page.locator('nav').waitFor()
}

async function scan(page, name) {
  if (!await page.evaluate(() => Boolean(window.axe))) {
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  }
  const violations = await page.evaluate(async () => {
    const result = await window.axe.run({ runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] } })
    return result.violations.map(v => [v.id, v.nodes.map(n => n.target)])
  })
  assert.deepEqual(violations, [], name + ' accessibility ' + JSON.stringify(violations))
}

async function responsivePages(open) {
  const passenger = await open('/passenger')
  const driver = await open('/driver')
  await scan(passenger, 'Passenger login')
  await scan(driver, 'Driver login')
  for (const [page, fail] of [[passenger, true], [driver, false]]) {
    await page.evaluate(failure => {
      const event = new Event('beforeinstallprompt', { cancelable: true })
      event.prompt = async () => {
        if (failure) throw new Error('Unavailable')
        return { outcome: 'accepted' }
      }
      window.dispatchEvent(event)
    }, fail)
    await click(page, 'Install')
    if (fail) await txt(page, /Install prompt unavailable/)
    await btn(page, 'Install').waitFor({ state: 'hidden' })
  }
  await login(passenger)
  await login(driver, true)
  for (const [page, menu] of [[passenger, ['Home','Trips','Payments','Account']], [driver, ['Drive','Schedule','Earnings','Profile']]]) {
    for (const name of menu) {
      await click(page, new RegExp('^' + name))
      for (const width of [320,390,768,1024,1366]) {
        await page.setViewportSize({ width, height: width === 320 ? 650 : 850 })
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        assert.ok(overflow <= 0, name + ' overflows by ' + overflow + 'px at ' + width)
        if (width === 390) await scan(page, name)
      }
    }
  }
  console.log('PASS 40 viewport checks and 10 automated accessibility scans')
}

async function trip(open) {
  const pax = await open('/passenger',390,844)
  const drv = await open('/driver',1280,800)
  await login(pax)
  await login(drv,true)
  await click(drv,'Accept ride')
  await click(drv,'Start pickup')
  await click(drv,'Mark arrived')
  await click(drv,/Passenger on board/)
  await fill(drv,'input[placeholder="Enter meter reading"]','140')
  await drv.getByLabel(/I received the cash/).check()
  await click(drv,'Complete trip')
  await txt(pax,'Trip summary')
  await pax.getByRole('radio',{name:'5 stars'}).click()
  await click(pax,/Submit Rating/)
  await txt(pax,'Plan your ride')
  await btn(pax,/Choose driver/).waitFor()
  await click(pax,/Choose driver/)
  await pax.getByLabel(/Choose your driver/).selectOption('DRV-01')
  await click(pax,/GCash/)
  await click(pax,'Confirm booking')
  await txt(drv,/New Ride Request/)
  await click(drv,'Decline')
  await click(drv,'Confirm Decline')
  await txt(pax,/declined/i)
  await click(pax,'Cancel')
  await txt(pax,'Plan your ride')
  console.log('PASS cash, feedback, new GCash request, decline and cancellation complete')
}

async function shift(open) {
  const drv = await open('/driver',390,844)
  await login(drv,true)
  await click(drv,'Decline')
  await click(drv,'Confirm Decline')
  await txt(drv,'Ready for requests')
  await drv.context().setOffline(true)
  await click(drv,'Level')
  await fill(drv,'input[name=battery]','63')
  await click(drv,'Save battery level')
  await txt(drv,'63%')
  const encrypted = await drv.evaluate(() => sessionStorage.getItem('buktramco_offline_queue'))
  assert.ok(encrypted && !encrypted.includes('battery') && !encrypted.includes('EV-01'))
  const replay = drv.waitForResponse(r => r.url().endsWith('/api/dispatch/sync-offline') && r.status() === 200)
  await drv.context().setOffline(false)
  const { syncedCount } = await (await replay).json()
  assert.equal(syncedCount, 1)
  await drv.waitForFunction(() => !sessionStorage.getItem('buktramco_offline_queue'))
  await click(drv,'Log Charge')
  await click(drv,'Start Charging')
  await click(drv,'Stop Charge')
  await fill(drv,'input[name=battery]','96')
  await fill(drv,'input[name=energy]','15.3')
  await click(drv,'Confirm end of charge')
  await txt(drv,'96%')
  await click(drv,/Street Hail/)
  await click(drv,'Start Metered Trip')
  await fill(drv,'input[placeholder="Enter meter reading"]','100')
  await drv.getByLabel(/I received the cash/).check()
  await click(drv,'Complete trip')
  await txt(drv,'Ready for requests')
  await click(drv,/^Earnings/)
  await fill(drv,'#remit-amount','100')
  await fill(drv,'#remit-ref','QA-DEPOSIT-1')
  await click(drv,'Submit Remittance to Finance')
  await txt(drv,/QA-DEPOSIT-1/)
  console.log('PASS driver offline battery sync, charging, street hail and remittance')
}

async function account(open) {
  const pax = await open('/passenger',390,844)
  await login(pax)
  await click(pax,/Notifications,/)
  await click(pax,'Mark all as read')
  await btn(pax,'Mark all as read').waitFor({state:'hidden'})
  await pax.keyboard.press('Escape')
  await click(pax,'Account')
  await click(pax,/Personal information/)
  await fill(pax,'#acct-full-name','Alexander Santos')
  await fill(pax,'#acct-mobile','09170001111')
  await click(pax,'Save Changes')
  await txt(pax,'Saved')
  await click(pax,'Back to Account')
  await txt(pax,'Alexander Santos')
  await click(pax,'Payments')
  for(const [method,digits] of [['GCash','1234'],['Credit Card','4343'],['Debit Card','8989']]){
   await click(pax,new RegExp('^'+method))
   await pax.locator('summary').first().click()
   await pax.getByLabel('Last four digits').fill(digits)
   await click(pax,'Save reminder')
   await click(pax,'Remove method ending in '+digits)
   await btn(pax,'Remove method ending in '+digits).waitFor({state:'hidden'})
  }
  await click(pax,'Account')
  await click(pax,/Password and security/)
  await fill(pax,'#chg-cur-pass','buktramco2026')
  await fill(pax,'#chg-new-pass','LocalAccount2026!')
  await fill(pax,'#chg-confirm-pass','LocalAccount2026!')
  await click(pax,'Save New Password')
  await txt(pax,/Password updated successfully/)
  await click(pax,'Back to Account')
  await click(pax,'Sign out')
  await fill(pax,'input[type=email]','alex.santos@passenger.ph')
  await fill(pax,'input[type=password]','LocalAccount2026!')
  await click(pax,'Sign in')
  await pax.locator('nav').waitFor()
  console.log('PASS account, notifications, reminders, password, relogin')
}

async function signup(open) {
  const pax = await open('/passenger')
  await click(pax, 'Create account')
  await fill(pax, '#user-reg-name', 'Test Rider')
  await fill(pax, '#user-reg-email', 'rider@example.test')
  await fill(pax, '#user-reg-phone', '09170001111')
  await fill(pax, '#user-reg-pass', 'LocalAccount2026!')
  await pax.locator('#user-reg-consent').check()
  await click(pax, 'Create Account')
  await txt(pax, 'Plan your ride')
  await click(pax, 'Expand map full screen')
  const map = pax.getByRole('dialog', { name: 'Full screen corridor map' })
  await map.waitFor()
  await map.getByRole('button', { name: 'Pickup', exact: true }).click()
  await pax.keyboard.press('Escape')
  await map.waitFor({ state: 'hidden' })
  await click(pax, 'Save place')
  await fill(pax, 'input[placeholder="Home or work"]', 'Test')
  await click(pax, 'Save address')
  await click(pax, 'Remove Test')
  await btn(pax, 'Remove Test').waitFor({ state: 'hidden' })
  await click(pax, 'Schedule')
  await fill(pax, 'input[type=date]', new Date(Date.now() + 172800000).toISOString().slice(0,10))
  await fill(pax, 'input[type=time]', '12:30')
  await click(pax, /Choose driver/)
  await pax.getByLabel(/Choose your driver/).selectOption('DRV-01')
  await click(pax, 'Debit Card')
  await click(pax, 'Confirm booking')
  await txt(pax, /Scheduled/i)
  await click(pax, 'Cancel')
  await txt(pax, 'Plan your ride')
  await click(pax, 'Account')
  await click(pax, /Help and safety/)
  await scan(pax, 'Help and safety')
  await fill(pax, '#support-subject', 'Ride follow-up')
  await fill(pax, '#support-details', 'Can you confirm the cancellation?')
  await click(pax, 'Submit Support Request')
  await txt(pax, 'Ride follow-up')
  console.log('PASS registration, saved places, scheduling, cancellation and support')
}

async function hostedPayment(open) {
  const { createHmac } = require('node:crypto')
  const { updateState } = require('../../backend/src/services/store.js')
  const original = globalThis.fetch
  const fixture = { paymongoSecretKey: 'sk_test_fixture', mobileOrigin: 'https://rides.example.test', paymongoWebhookSecret: 'test-only' }
  const previous = Object.fromEntries(Object.keys(fixture).map(key => [key, env[key]]))
  Object.assign(env, fixture)
  try {
    await updateState(state => {
      Object.assign(state.governance, { phase2Approved: true, phase2Provider: 'paymongo' })
      state.bookings.find(b => b.id === 'BK-2043').payment = 'GCash'
    })
    let reference
    const checkout = 'https://checkout.paymongo.com/browser'
    globalThis.fetch = async (url, options) => {
      assert.equal(url, 'https://api.paymongo.com/v2/checkout_sessions')
      const payload = JSON.parse(options.body).data.attributes
      assert.equal(payload.line_items[0].amount, 14000)
      reference = payload.reference_number
      return Response.json({ data: { id: 'cs_browser', attributes: { checkout_url: checkout } } })
    }
    const pax = await open('/passenger')
    const origin = new URL(pax.url()).origin
    await pax.route(checkout, r => r.fulfill({ body: 'Test checkout', contentType: 'text/html' }))
    const drv = await open('/driver')
    await login(pax)
    await login(drv, true)
    await click(drv, 'Accept ride')
    await click(drv, 'Start pickup')
    await click(drv, 'Mark arrived')
    await click(drv, /Passenger on board/)
    await fill(drv, 'input[placeholder="Enter meter reading"]', '140')
    await click(drv, 'Complete trip')
    await click(drv, /^Earnings/)
    const qrTotal = drv.getByText('QR / GCash', { exact: true }).locator('..')
    const totalValue = async () => Number((await qrTotal.innerText()).replace(/[^0-9.]/g, ''))
    const before = await totalValue()
    await click(pax, /Pay .* with PayMongo/)
    await pax.waitForURL(checkout)
    await pax.goto(origin + '/passenger?payment=' + reference)
    await btn(pax, /Pay .* with PayMongo/).waitFor()
    const payments = [{ id: 'pay_browser', attributes: { amount: 14000, currency: 'PHP', status: 'paid', source: { type: 'gcash' } } }]
    const session = { id: 'cs_browser', attributes: { reference_number: reference, payments } }
    const raw = JSON.stringify({ event_type: 'send.webhook', data: { type: 'checkout_session.payment.paid', livemode: false, data: session } })
    const time = Math.floor(Date.now() / 1000)
    const sig = createHmac('sha256', env.paymongoWebhookSecret).update(time + '.' + raw).digest('hex')
    const response = await original(origin + '/api/payments/webhooks/gateway', {
      method: 'POST', body: raw,
      headers: { 'Content-Type': 'application/json', 'Paymongo-Signature': 't=' + time + ',te=' + sig + ',li=' },
    })
    assert.equal(response.status, 200)
    await txt(pax, 'Paid · ' + reference)
    await qrTotal.getByText(new RegExp(String(before + 140))).waitFor()
    assert.equal(await totalValue(), before + 140)
    console.log('PASS hosted GCash fixture, pending on return, receipt and driver totals after signed webhook')
  } finally {
    globalThis.fetch = original
    Object.assign(env, previous)
  }
}

async function main() {
  assert.ok(env.isTestRun && !env.supabaseUrl && !env.paymongoSecretKey)
  const app = express()
  app.use(express.static('dist-mobile'))
  app.get(['/passenger', '/driver'], (_req, res) => res.sendFile(path.resolve('dist-mobile/index.html')))
  const server = http.createServer(app)
  initWebSocketHub(server)
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const origin = 'http://127.0.0.1:' + server.address().port
  env.corsOrigin = origin
  app.use(createApp())
  const errors = []
  let browser
  async function open(route, width = 390, height = 844) {
    const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block' })
    page.setDefaultTimeout(12000)
    page.on('pageerror', e => errors.push(e.message))
    page.on('dialog', dialog => dialog.accept())
    await page.route('**/*', r => r.request().url().startsWith(origin + '/') ? r.continue() : r.abort())
    await page.goto(origin + route)
    await page.locator('h1').first().waitFor()
    return page
  }
  try {
    browser = await chromium.launch({ executablePath: browserPath() })
    for (const flow of [signup, hostedPayment, responsivePages, trip, shift, account]) {
      await resetLocalDemoState()
      await flow(open)
      await Promise.all(browser.contexts().map(context => context.close()))
      assert.deepEqual(errors, [])
    }
  } finally {
    await browser?.close()
    server.close()
  }
}

main().catch(error => { console.error(error); process.exitCode = 1 })
