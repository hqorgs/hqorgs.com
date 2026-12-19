import { strict as assert } from 'node:assert'
import { catalog, quoteBundle } from '../resources/data/bundle'
import { listedProducts, site } from '../resources/data/site'

// Only public pages and a deliberately invalid proof. Never create a pairing,
// send email, contact Stripe or mutate subscriptions from deployment checks.
const revision = crypto.randomUUID()
const expectsLive = /^HQ_BUNDLE_STRIPE_KEY=.+$/m.test(await Bun.file('.env.production').text())
const options = { redirect: 'error', signal: AbortSignal.timeout(45_000) } as const
let checked = 0
for (let i = 0; i < Math.max(...catalog.map(app => app.plans.length)); i++) {
  const selection: Record<string, string> = {}
  for (const app of catalog) {
    const plan = app.plans[i]
    if (plan) {
      selection[app.slug] = plan.key
      checked++
    }
  }
  const query = new URLSearchParams({ ...selection, check: revision })
  const response = await fetch(`${site.url}/?${query}`, options)
  assert.equal(response.status, 200)
  const html = await response.text()
  for (const product of listedProducts)
    assert(html.includes(`class="primary" href="${product.href}"`), `Missing product link for ${product.name}`)
  const quote = quoteBundle(selection)
  for (const amount of [quote.subtotal, quote.savings, quote.total])
    assert(html.includes(`<dd>${amount}</dd>`), `Wrong deployed estimate for tier ${i + 1}`)
  assert.equal(!html.includes('Estimates only.'), expectsLive, 'Published billing availability disagrees with deployment')
}
const invalid = await fetch(`${site.url}/api/bundle/activate`, {
  ...options,
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ proof: 'invalid' }),
})
assert.equal(invalid.status, 403)
assert.equal((await invalid.json()).error, 'invalid')
assert.match(invalid.headers.get('cache-control') ?? '', /no-store/i)
console.log(`Verified ${listedProducts.length} product links, ${checked} tier estimates and invalid proof rejection.`)
