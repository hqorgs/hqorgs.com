import { strict as assert } from 'node:assert'
import Stripe from 'stripe'
import { fulfill } from '../app/Billing/bundle'
import { catalog, percentOff } from '../resources/data/bundle'

// Opt-in only. Never read a production key, reuse a real customer, or send mail.
const key = process.env.HQ_BUNDLE_SANDBOX_KEY
if (!key?.startsWith('sk_test_'))
  throw new Error('A Stripe sandbox key in HQ_BUNDLE_SANDBOX_KEY is required.')

const stripe = new Stripe(key, { maxNetworkRetries: 3 })
const email = `hq-bundle-${crypto.randomUUID()}@example.com`
const metadata = { purpose: 'HQ bundle sandbox check' }
const customer = await stripe.customers.create({
  email,
  payment_method: 'pm_card_visa',
  invoice_settings: { default_payment_method: 'pm_card_visa' },
  metadata,
})
const products: string[] = []
const expected = new Map<string, number>()
try {
  for (const app of catalog) {
    const plan = app.plans[0]!
    const product = await stripe.products.create({ name: `${app.name} ${plan.label}`, metadata })
    products.push(product.id)
    const price = await stripe.prices.create({
      product: product.id,
      currency: 'usd',
      unit_amount: plan.cents,
      recurring: { interval: 'month' },
    })
    const subscription = await stripe.subscriptions.create({
      customer: customer.id,
      items: [{ price: price.id }],
      metadata,
    })
    expected.set(subscription.id, plan.cents * (100 - percentOff) / 100)
  }
  const first = await fulfill(email, stripe, 'test')
  assert(first.eligible && first.applied === catalog.length)
  const replay = await fulfill(email, stripe, 'test')
  assert(replay.eligible && replay.count === catalog.length && replay.applied === 0)
  for (const [subscription, cents] of expected) {
    const invoice = await stripe.invoices.createPreview({ customer: customer.id, subscription })
    assert.equal(invoice.amount_due, cents)
  }
  console.log(`Verified ${expected.size} next invoices and idempotent retry.`)
}
finally {
  await stripe.customers.del(customer.id)
  for (const product of products) {
    await stripe.products.update(product, { active: false })
    await stripe.coupons.del(`hq_stacks_v1_${product}`).catch((error) => {
      if (error.code !== 'resource_missing')
        throw error
    })
  }
}
