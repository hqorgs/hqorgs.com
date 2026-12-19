import type Stripe from 'stripe'
import { stacksIdempotencyKey } from '@stacksjs/payments'
import { catalog, minimumApps, months, percentOff, quoteBundle } from '../../resources/data/bundle'

interface StripeApi {
  customers: Pick<Stripe['customers'], 'list'>
  subscriptions: Pick<Stripe['subscriptions'], 'retrieve' | 'list'>
  coupons: Pick<Stripe['coupons'], 'create' | 'retrieve'>
  subscriptionItems: Pick<Stripe['subscriptionItems'], 'update'>
}

type Mode = 'test' | 'live'

export async function ensureBundleCoupon(api: StripeApi, product: string) {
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

interface Item {
  id: string
  subscription: string
  product: string
  app: string
  plan: string
  active: boolean
}

async function inspect(api: StripeApi, id: string, email: string, mode: Mode): Promise<Item | undefined> {
  const sub = await api.subscriptions.retrieve(id, { expand: ['customer', 'items.data.price.product', 'latest_invoice', 'items.data.discounts'] })
  const customer = sub.customer
  const invoice = sub.latest_invoice
  if (typeof customer === 'string' || customer.deleted || customer.email !== email
    || customer.discount || sub.discounts.length || sub.status !== 'active' || sub.cancel_at_period_end || sub.cancel_at
    || sub.pause_collection || sub.schedule || sub.pending_update || sub.items.has_more
    || sub.livemode !== (mode === 'live') || !invoice || typeof invoice === 'string'
    || invoice.status !== 'paid' || invoice.amount_paid <= 0 || invoice.collection_method !== 'charge_automatically')
    return

  const base = sub.items.data.filter(item => item.price.recurring?.usage_type === 'licensed')
  const item = base[0]
  if (!item || base.length !== 1 || item.quantity !== 1)
    return
  const { product, recurring, currency, unit_amount, lookup_key } = item.price
  if (typeof product === 'string' || product.deleted || currency !== 'usd'
    || recurring?.interval !== 'month' || recurring.interval_count !== 1)
    return

  const marker = item.metadata.stacks_bundle
  const discount = item.discounts[0]
  const source = typeof discount === 'object' && discount?.source.coupon
  const couponId = typeof source === 'string' ? source : source && source.id
  if (marker || item.discounts.length) {
    if (marker !== 'v1' || item.discounts.length !== 1 || couponId !== `hq_stacks_v1_${product.id}`)
      return
  }
  for (const app of catalog) {
    const plan = app.plans.find(entry => entry.cents === unit_amount && (lookup_key
      ? lookup_key === `${app.slug}_${entry.key}_monthly`
      : product.name.toLowerCase() === `${app.name} ${entry.label}`.toLowerCase()
        || (app.slug === 'statushq' && product.name === 'Status Pro')))
    if (plan)
      return { id: item.id, subscription: id, product: product.id, app: app.slug, plan: plan.key, active: !!marker }
  }
}

// Only the verified inbox is an input. The calculator, browser and CLI never choose Stripe objects.
export async function fulfill(email: string, api: StripeApi, mode: Mode) {
  if (!email || !['live', 'test'].includes(mode))
    throw new Error('Missing billing context')
  const customers = await api.customers.list({ email, limit: 10 })
  if (customers.has_more)
    throw new Error('Too many matches')
  const matches = new Map<string, Item | null>()
  for (const customer of customers.data) {
    const subscriptions = await api.subscriptions.list({ customer: customer.id, status: 'active', limit: 30 })
    if (subscriptions.has_more)
      throw new Error('Too many subscriptions')
    for (const sub of subscriptions.data) {
      const item = await inspect(api, sub.id, email, mode)
      if (item)
        matches.set(item.app, matches.has(item.app) ? null : item)
    }
  }
  // Skip ambiguous duplicates. Count an active grant on retry, never renew an expired grant.
  const items = [...matches.values()].filter((item): item is Item => !!item)
  if (items.length < minimumApps)
    return { eligible: false as const }

  const pending = items.filter(item => !item.active)
  for (const item of pending) {
    const couponId = await ensureBundleCoupon(api, item.product)
    const current = await inspect(api, item.subscription, email, mode)
    if (!current || current.id !== item.id || current.product !== item.product || current.plan !== item.plan || current.app !== item.app)
      throw new Error('Subscription changed')
    if (!current.active) {
      await api.subscriptionItems.update(item.id, {
        discounts: [{ coupon: couponId }],
        metadata: { stacks_bundle: 'v1' },
        proration_behavior: 'none',
      }, { idempotencyKey: stacksIdempotencyKey('bundle.apply', item.id, 'v1') })
    }
  }

  const quote = quoteBundle(Object.fromEntries(items.map(item => [item.app, item.plan])))
  return { eligible: true as const, total: quote.total, savings: quote.savings, count: items.length, applied: pending.length }
}
