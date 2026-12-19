import { expect, it } from 'bun:test'
import { fulfill } from '../../scripts/bundle'

const claim = {
  review: 'HQ-42',
  email: 'team@example.org',
  plans: [
    { app: 'bughq', plan: 'pro', subscription: 'sub_bug' },
    { app: 'statushq', plan: 'pro', subscription: 'sub_status' },
  ],
}

function fixture() {
  const writes: string[] = []
  const status = {
    id: 'si_status', discounts: [] as string[], metadata: {}, quantity: 1,
    price: {
      product: { id: 'prod_status', name: 'Status Pro' }, currency: 'usd', unit_amount: 900,
      recurring: { interval: 'month', interval_count: 1, usage_type: 'licensed' },
    },
  }
  const bug = {
    ...status, id: 'si_bug', discounts: [],
    price: { ...status.price, product: { id: 'prod_bug', name: 'bughq Pro' }, unit_amount: 1900, lookup_key: 'bughq_pro_monthly' },
  }
  const api = {
    subscriptions: {
      retrieve: async (id: string) => ({
        id, livemode: false, customer: { email: claim.email }, status: 'active', discounts: [],
        items: { data: [id === 'sub_bug' ? bug : status] },
      }),
    },
    coupons: {
      retrieve: async () => { throw Object.assign(new Error('No such coupon'), { code: 'resource_missing' }) },
      create: async (params: { id: string }) => {
        writes.push(params.id)
        return { ...params, valid: true }
      },
    },
    subscriptionItems: {
      update: async (id: string) => { writes.push(id) },
    },
  }
  return { api: api as unknown as Parameters<typeof fulfill>[1], writes, status }
}

it('validates all subscriptions before any writes and previews by default', async () => {
  const { api, status, writes } = fixture()
  await fulfill(claim, api)
  expect(writes).toEqual([])
  status.discounts.push('di_other')
  await expect(fulfill(claim, api, 'test')).rejects.toThrow()
  expect(writes).toEqual([])
})

it('restricts coupons to the two base products and targets only their items', async () => {
  const { api, writes } = fixture()
  const result = await fulfill(claim, api, 'test')
  expect(writes).toEqual(['hq_stacks_v1_prod_bug', 'si_bug', 'hq_stacks_v1_prod_status', 'si_status'])
  expect(result.total).toBe('$22.40')
})

it('rejects mismatched owners, duplicate apps and live mode with test data', async () => {
  const { api, writes } = fixture()
  await expect(fulfill({ ...claim, email: 'another@example.org' }, api, 'test')).rejects.toThrow()
  await expect(fulfill({ ...claim, plans: [...claim.plans, claim.plans[0]!] }, api, 'test')).rejects.toThrow()
  await expect(fulfill(claim, api, 'live')).rejects.toThrow()
  expect(writes).toEqual([])
})

it('does not replace a discount on retry or reset the duration after expiry', async () => {
  const { api, status, writes } = fixture()
  status.metadata = { stacks_bundle: claim.review }
  status.discounts.push('di_previous')
  expect((await fulfill(claim, api, 'test')).stripeItems).toBe(1)
  expect(writes).not.toContain('si_status')
  status.discounts = []
  await expect(fulfill(claim, api, 'test')).rejects.toThrow()
})

it('lists separately invoiced licences for manual fulfillment', async () => {
  const { api } = fixture()
  const result = await fulfill({ ...claim, plans: [claim.plans[0]!, { app: 'reportshq', plan: 'hobby', invoice: 'INV-123' }] }, api)
  expect(result.manual).toEqual(['ReportsHQ Hobby: 720 USD cents/month'])
  expect(result.stripeItems).toBe(1)
})

it('fails closed on an altered catalog price or an incompatible Stripe coupon', async () => {
  const { api, status, writes } = fixture()
  status.price.unit_amount = 901
  await expect(fulfill(claim, api, 'test')).rejects.toThrow('Unexpected Stripe product')
  status.price.unit_amount = 900
  Object.assign(api.coupons, { retrieve: async () => ({ valid: true, percent_off: 99 }) })
  await expect(fulfill(claim, api, 'test')).rejects.toThrow('Coupon conflict')
  expect(writes).toEqual([])
})
