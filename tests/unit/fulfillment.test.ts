import { expect, it } from 'bun:test'
import { fulfill } from '../../app/Billing/bundle'
import { catalog } from '../../resources/data/bundle'

const email = 'team@example.org'

function fixture() {
  const writes: string[] = []
  const subscriptions = catalog.map(({ name, plans }, index) => {
    const plan = plans[0]!
    const price = {
      currency: 'usd', unit_amount: plan.cents, product: { id: `prod_${index}`, name: `${name} ${plan.label}` },
      recurring: { interval: 'month', interval_count: 1, usage_type: 'licensed' },
    }
    const item = { id: `si_${index}`, price, quantity: 1, metadata: { stacks_bundle: '' }, discounts: [] as unknown[] }
    return {
      id: `sub_${index}`, status: 'active', customer: { email }, livemode: false, discounts: [] as string[],
      latest_invoice: { status: 'paid', amount_paid: plan.cents, collection_method: 'charge_automatically' },
      items: { data: [item] },
    }
  })
  const api = {
    customers: { list: async () => ({ data: [{ id: 'cus_team' }] }) },
    subscriptions: {
      list: async () => ({ data: subscriptions }),
      retrieve: async (id: string) => subscriptions.find(s => s.id === id),
    },
    coupons: {
      retrieve: async () => { throw Object.assign(new Error('Missing'), { code: 'resource_missing' }) },
      create: async (params: any) => {
        expect(params.percent_off).toBe(20)
        expect(params.duration_in_months).toBe(12)
        expect(params.applies_to.products).toEqual([params.id.slice('hq_stacks_v1_'.length)])
        return params
      },
    },
    subscriptionItems: {
      update: async (id: string, params: any) => {
        expect(params.proration_behavior).toBe('none')
        const item = subscriptions.flatMap(s => s.items.data).find(i => i.id === id)!
        item.discounts.push({ source: params.discounts[0] })
        item.metadata = params.metadata
        writes.push(id)
      },
    },
  }
  return { api: api as unknown as Parameters<typeof fulfill>[1], writes, subscriptions }
}

it('discovers every monthly base and can resume without extending the grant', async () => {
  const { api, writes, subscriptions } = fixture()
  expect(await fulfill(email, api, 'test')).toMatchObject({ count: 11, applied: 11, total: '$199.20' })
  expect(await fulfill(email, api, 'test')).toMatchObject({ applied: 0 })
  subscriptions[0]!.items.data[0]!.discounts = []
  expect(await fulfill(email, api, 'test')).toMatchObject({ applied: 0, count: 10 })
  expect(writes).toHaveLength(11)
})

it('skips foreign owners, nonmonthly, unpaid, competing, changed, duplicated and metered plans', async () => {
  const { api, writes, subscriptions: subs } = fixture()
  subs[0]!.customer.email = 'other@example.org'
  subs[1]!.items.data[0]!.price.recurring.interval = 'year'
  subs[2]!.latest_invoice.amount_paid = 0
  subs[3]!.discounts.push('other')
  subs[4]!.items.data[0]!.price.unit_amount++
  subs[5]!.items.data[0]!.price.recurring.usage_type = 'metered'
  subs.push({ ...subs[6]!, id: 'duplicate' })
  subs[7]!.status = 'past_due'
  subs[8]!.items.data[0]!.quantity = 2
  subs[9]!.items.data[0]!.discounts.push('other')
  expect(await fulfill(email, api, 'test')).toEqual({ eligible: false })
  expect(writes).toEqual([])
})

it('never mixes modes or uses a conflicting coupon', async () => {
  const { api, writes } = fixture()
  expect(await fulfill(email, api, 'live')).toEqual({ eligible: false })
  Object.assign(api.coupons, { retrieve: async () => ({ valid: true, percent_off: 99 }) })
  await expect(fulfill(email, api, 'test')).rejects.toThrow('Coupon conflict')
  expect(writes).toEqual([])
})
