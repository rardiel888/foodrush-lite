import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { fixture, buyer, owner, other } from './helpers.mjs'
import { copyStore, openStore } from '../server/store.mjs'
import { serve } from './helpers.mjs'
import { join } from 'node:path'

const role = (p, type, name) => p.getByRole(type, { name, exact: true })
const button = (p, name) => role(p, 'button', name)
const click = (p, name) => button(p, name).click()
const link = (p, name) => role(p, 'link', name).click()
const seen = (p, value) => p.getByText(value, { exact: true }).first().waitFor()
const input = (p, name, value) => p.locator('form [name="' + name + '"]').fill(value)
const dialog = (p) => p.getByRole('dialog')
const submit = (p) => dialog(p).locator('button[type=submit]').click()

async function layout(p, label) {
  await p.evaluate(() => document.fonts.ready)
  const stats = await p.evaluate(() => ({
    width: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
    bad: [...document.querySelectorAll('dialog, .ticket, .dish, .inventory li, .summary, .cover, .mast')]
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.className || el.tagName),
  }))
  assert.equal(stats.width, stats.content, label)
  assert.deepEqual(stats.bad, [], label)
}
async function auth(p, user, register = false) {
  if (register) {
    await click(p, 'New customer? Create account')
    await input(p, 'name', user.name)
  }
  await input(p, 'email', user.email)
  await input(p, 'password', user.password)
  await submit(p)
  await button(p, 'Account').waitFor()
}
async function staffSession(p) {
  await click(p, 'Sign in')
  await auth(p, owner)
  await role(p, 'heading', 'Kitchen').waitFor()
}
async function orderBag(p, id = 'Dockside double') {
  await click(p, 'Add ' + id)
  await click(p, 'Your bag · 1')
  await dialog(p).waitFor()
}
async function edits(k, p) {
  await link(k, 'Manage')
  await click(k, 'Restaurant settings')
  await input(k, 'fee', '2,50')
  await input(k, 'contact', 'North Pier')
  await submit(k)
  await seen(k, 'Saved · Pier Seven')
  await click(k, 'New dish')
  await input(k, 'name', 'Café special')
  await input(k, 'description', 'A small cup')
  await input(k, 'price', '0')
  await submit(k)
  await dialog(k).getByRole('alert').waitFor()
  await input(k, 'price', '1.25')
  await k.locator('[name="art"]').selectOption('soda')
  await submit(k)
  await seen(k, 'Saved · Café special')
  await k.getByRole('searchbox').fill('Café')
  assert.equal(await k.locator('.inventory li').count(), 1)
  await click(k, 'Edit Café special')
  await k.locator('[name="active"]').uncheck()
  await submit(k)
  await seen(k, 'Paused')
  await layout(k, 'inventory')
  assert.equal(
    await role(k, 'link', 'View on Codester').getAttribute('href'),
    'https://www.codester.com/items/79695/multi-restaurant-food-delivery-nodejs'
  )
  assert.equal(
    await role(k, 'link', 'Try full demo').getAttribute('href'),
    'https://foodrush-demo.srv1700408.hstgr.cloud/'
  )
  await input(p, 'address', '21 Sample Street')
  await click(p, 'Place order')
  await seen(p, 'The menu changed. Check quantities and the new total before confirming.')
  await seen(p, '$15.00')
  await click(p, 'Confirm updated order')
  await seen(p, 'Order received #1')
  await layout(p, 'confirmed order')
  await link(k, 'Kitchen')
}
async function workflow(k, p) {
  await seen(k, buyer.name)
  await click(k, 'Accept order')
  await click(k, 'Start preparing')
  await click(k, 'Mark dispatched')
  await layout(k, 'dispatch confirmation')
  await click(k, 'Go back')
  await click(k, 'Mark dispatched')
  await click(k, 'Yes, dispatched')
  await seen(k, 'No orders in progress')
  await click(k, 'History')
  await seen(k, 'Dispatched')
  await click(p, 'Refresh')
  await click(p, 'View closed orders')
  await seen(p, 'Dispatched')
  await p.locator('summary').click()
  await seen(p, 'Accepted')
  await layout(p, 'history')
}
async function retry(p, site) {
  await link(p, 'Menu')
  await orderBag(p)
  await input(p, 'address', 'Other Sample Street')
  let key
  await p.route(
    '**/api/orders',
    async (route) => {
      key = route.request().postDataJSON().attempt
      await route.abort()
    },
    { times: 1 }
  )
  await click(p, 'Place order')
  await button(p, 'Check order').waitFor()
  await click(p, 'Check order')
  await button(p, 'Retry with same reference').waitFor()
  const saved = await p.evaluate(() => JSON.stringify(sessionStorage))
  assert.ok(!saved.includes('Sample Street') && !saved.includes(buyer.password) && saved.includes(key))
  await p.reload()
  await button(p, 'Retry with same reference').waitFor()
  await input(p, 'address', 'Other Sample Street')
  let retryKey
  await p.route(
    '**/api/orders',
    async (route) => {
      retryKey = route.request().postDataJSON().attempt
      await route.fetch()
      await route.abort()
    },
    { times: 1 }
  )
  await click(p, 'Retry with same reference')
  await button(p, 'Check order').waitFor()
  assert.equal(key, retryKey)
  await p.reload()
  await seen(p, 'Order found #2')
  assert.equal(site.db.prepare('SELECT count(*) n FROM orders').get().n, 2)
  await click(p, 'Cancel order')
  await click(p, 'Go back')
  await click(p, 'Cancel order')
  await click(p, 'Yes, cancel order')
  await seen(p, 'No orders in progress')
}
async function secondTab(p, site) {
  const otherTab = await p.context().newPage()
  try {
    await otherTab.goto(site.origin)
    await click(otherTab, 'Account')
    await click(otherTab, 'Sign out')
    await click(otherTab, 'Sign in')
    await auth(otherTab, other, true)
    await p.bringToFront()
    await p.evaluate(() => window.dispatchEvent(new Event('focus')))
    await seen(p, 'The account changed in another tab. Check who is signed in.')
    await click(p, 'Account')
    await seen(p, other.email)
    await click(p, 'Close')
    await link(p, 'My orders')
    await click(p, 'History')
    await seen(p, 'No closed orders yet')
  } finally {
    await otherTab.close()
  }
}
async function archive(browser, site, viewport) {
  const file = join(site.root, 'archive.sqlite')
  await copyStore(file)
  const snapshot = await serve(openStore(file, true), { archive: true })
  const context = await browser.newContext({ viewport, locale: 'en-US' })
  const p = await context.newPage()
  p.setDefaultTimeout(6500)
  try {
    await p.goto(snapshot.origin)
    await seen(p, 'Order archive · Read only')
    assert.equal(await p.locator('.bag, .buy button').count(), 0)
    await staffSession(p)
    await seen(p, 'Dispatched')
    assert.equal(await role(p, 'link', 'Manage').count(), 0)
    await layout(p, 'archive')
  } finally {
    await context.close()
    await snapshot.close()
  }
}

async function scenario(engine, width) {
  const site = await fixture()
  console.log('Testing', engine.name(), width)
  let browser
  const faults = []
  try {
    const webkitPath = engine === webkit && process.env.WEBKIT_EXECUTABLE
    browser = await engine.launch(webkitPath ? { executablePath: webkitPath } : {})
    const viewport = { width, height: width <= 400 ? 800 : 960 }
    const page = async () => {
      const context = await browser.newContext({ viewport, locale: 'en-US' })
      const p = await context.newPage()
      p.setDefaultTimeout(7000)
      p.on('pageerror', (e) => faults.push(e.name + ' ' + e.message.slice(0, 90)))
      p.on('request', (r) => {
        if (!r.url().startsWith(site.origin + '/')) faults.push('Unexpected network request')
      })
      p.on('console', (m) => {
        if (/Content Security Policy|Refused to/i.test(m.text())) faults.push('CSP')
      })
      await p.goto(site.origin)
      await role(p, 'heading', 'Pier Seven').waitFor()
      return p
    }
    const p = await page()
    const k = await page()
    await layout(p, 'menu')
    await p.getByRole('searchbox').fill('basil')
    assert.equal(await p.locator('.dish').count(), 1)
    await p.getByRole('searchbox').fill('')
    await p.locator('select').selectOption('low')
    assert.equal(await p.locator('.dish h3').first().innerText(), 'Pink lemonade')
    await click(p, 'Cambiar a español')
    assert.equal(await p.locator('html').getAttribute('lang'), 'es')
    await layout(p, 'menú')
    await click(p, 'Switch to English')
    const entry = button(p, 'Sign in')
    await entry.focus()
    await entry.press('Enter')
    await dialog(p).waitFor()
    await p.keyboard.press('Escape')
    await dialog(p).waitFor({ state: 'detached' })
    assert.equal(await entry.evaluate((e) => e === document.activeElement), true)
    await staffSession(k)
    await orderBag(p)
    await click(p, 'Sign in to order')
    await auth(p, buyer, true)
    await button(p, 'Place order').waitFor()
    await layout(p, 'checkout')
    await edits(k, p)
    await workflow(k, p)
    await retry(p, site)
    await secondTab(p, site)
    await archive(browser, site, viewport)
    await click(k, 'Cambiar a español')
    await link(k, 'Gestionar')
    await click(k, 'Nuevo plato')
    await layout(k, 'nuevo plato')
    assert.deepEqual(faults, [])
    console.log(
      'PASS',
      engine.name(),
      width,
      'menu, auth, kitchen, prices, history, recovery, tabs, archive, ES/EN'
    )
  } finally {
    if (browser) await browser.close()
    await site.close()
  }
}

for (const engine of [chromium, webkit]) {
  for (const width of [1366, 320]) await scenario(engine, width)
}
