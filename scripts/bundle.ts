import type { Stripe } from '@stacksjs/payments'
import { stacksIdempotencyKey, stripe } from '@stacksjs/payments'
import { catalog, minimumApps, months, percentOff, quoteBundle } from '../resources/data/bundle'

interface Claim {
  review: string
  email: string
  plans: { app: string, plan: string, subscription?: string, invoice?: string }[]
}

interface StripeApi {
  subscriptions: Pick<Stripe['subscriptions'], 'retrieve'>
  coupons: Pick<Stripe['coupons'], 'create' | 'retrieve'>
  subscriptionItems: Pick<Stripe['subscriptionItems'], 'update'>
}

type Mode = 'preview' | 'test' | 'live'

async function coupon(api: StripeApi, product: string) {
  const id = `hq_stacks_v1_${product}`
  try {
    const existing = await api.coupons.retrieve(id, { expand: ['applies_to'] })
    if (!existing.valid || existing.percent_off !== percentOff || existing.duration !== 'repeating'
      || existing.duration_in_months !== months || existing.applies_to?.products.length !== 1
      || existing.applies_to.products[0] !== product)
      throw new Error(`Coupon conflict for ${product}`)
    return existing.id
  }
  catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'resource_missing'))
      throw error
  }
  const created = await api.coupons.create({
    id,
    name: 'Stacks HQ bundle',
    applies_to: { products: [product] },
    percent_off: percentOff,
    duration: 'repeating',
    duration_in_months: months,
  }, { idempotencyKey: stacksIdempotencyKey('bundle.coupon', id) })
  return created.id
}

// Trusted operator input only. A public quote cannot establish ownership or grant a discount.
export async function fulfill(claim: Claim, api: StripeApi, mode: Mode = 'preview') {
  if (!['preview', 'test', 'live'].includes(mode) || !/^[a-z0-9_-]{3,64}$/i.test(claim.review || '')
    || !claim.email?.includes('@') || !Array.isArray(claim.plans) || claim.plans.length < minimumApps)
    throw new Error('A reviewed Stacks project, billing email and at least two plans are required.')

  const selected = new Map<string, string>()
  const references = new Set<string>()
  const pending: { id: string, product: string }[] = []
  const manual: string[] = []
  for (const line of claim.plans) {
    const app = catalog.find(entry => entry.slug === line.app)
    const plan = app?.plans.find(entry => entry.key === line.plan)
    const reference = line.subscription || line.invoice
    if (!app || !plan || selected.has(line.app) || !reference || references.has(reference)
      || Boolean(line.subscription) === Boolean(line.invoice))
      throw new Error('Each app needs one distinct paid subscription or reviewed invoice.')
    selected.set(line.app, plan.key)
    references.add(reference)

    if (line.invoice) {
      if (!/^[a-z0-9_-]{3,100}$/i.test(line.invoice))
        throw new Error('Invalid invoice reference.')
      manual.push(`${app.name} ${plan.label}: ${plan.cents * (100 - percentOff) / 100} USD cents/month`)
      continue
    }

    if (!line.subscription || !/^sub_[a-zA-Z0-9]+$/.test(line.subscription))
      throw new Error('Invalid subscription reference.')
    const sub = await api.subscriptions.retrieve(line.subscription, { expand: ['customer', 'items.data.price.product'] })
    const customer = sub.customer
    if (typeof customer === 'string' || customer.deleted || customer.email?.toLowerCase() !== claim.email.toLowerCase()
      || customer.discount || sub.discounts.length || sub.status !== 'active' || sub.cancel_at_period_end || sub.cancel_at
      || sub.pause_collection || sub.schedule || sub.pending_update || sub.items.has_more
      || (mode !== 'preview' && sub.livemode !== (mode === 'live')))
      throw new Error(`Check ${app.name} ownership, billing mode, status and existing discounts.`)

    const base = sub.items.data.filter(item => item.price.recurring?.usage_type === 'licensed')
    const item = base[0]
    if (!item || base.length !== 1 || item.quantity !== 1)
      throw new Error(`Expected one base plan for ${app.name}.`)
    const { product, recurring, currency, unit_amount, lookup_key } = item.price
    const expected = `${app.name} ${plan.label}`.toLowerCase()
    if (typeof product === 'string' || product.deleted || currency !== 'usd' || unit_amount !== plan.cents
      || recurring?.interval !== 'month' || recurring.interval_count !== 1
      || (lookup_key ? lookup_key !== `${app.slug}_${plan.key}_monthly`
        : product.name.toLowerCase() !== expected && !(line.app === 'statushq' && product.name === 'Status Pro')))
      throw new Error(`Unexpected Stripe product or monthly price for ${app.name}.`)

    if (item.metadata.stacks_bundle === claim.review && item.discounts.length === 1)
      continue
    if (item.discounts.length || item.metadata.stacks_bundle)
      throw new Error(`${app.name} already has a discount or previous bundle.`)
    pending.push({ id: item.id, product: product.id })
  }

  // Preflight every account before creating a coupon. Retry the same review after a partial failure.
  if (mode !== 'preview') {
    for (const item of pending) {
      const couponId = await coupon(api, item.product)
      await api.subscriptionItems.update(item.id, {
        discounts: [{ coupon: couponId }],
        metadata: { stacks_bundle: claim.review },
        proration_behavior: 'none',
      }, { idempotencyKey: stacksIdempotencyKey('bundle.apply', item.id, claim.review) })
    }
  }
  const quote = quoteBundle(Object.fromEntries(selected))
  return { mode, total: quote.total, savings: quote.savings, stripeItems: pending.length, manual }
}

if (import.meta.main) {
  const [file, flag] = Bun.argv.slice(2)
  if (!file || (flag && !['--apply-test', '--apply-live'].includes(flag)))
    throw new Error('Usage: bun scripts/bundle.ts <review.json> [--apply-test | --apply-live]')
  const mode = flag === '--apply-live' ? 'live' : flag === '--apply-test' ? 'test' : 'preview'
  console.log(await fulfill(await Bun.file(file).json(), stripe, mode))
}
