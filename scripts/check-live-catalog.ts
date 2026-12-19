import { decryptValue } from '@stacksjs/env/crypto'
import { parseEnv } from 'node:util'
import Stripe from 'stripe'
import { catalog, months, percentOff } from '../resources/data/bundle'

// Read only the bundle credential. No Stripe responses or SDK exceptions in CI logs.
async function check() {
  const encrypted = parseEnv(await Bun.file('.env.production').text()).HQ_BUNDLE_STRIPE_KEY
  const privateKey = process.env.DOTENV_PRIVATE_KEY_PRODUCTION
  if (!privateKey || !encrypted?.startsWith('encrypted:'))
    return false
  const key = decryptValue(encrypted, privateKey)
  if (!key.startsWith('rk_live_'))
    return false

  const api = new Stripe(key, { maxNetworkRetries: 2, timeout: 10_000 })
  let checked = 0
  for (const app of catalog) {
    const keys = app.plans.map(plan => `${app.slug}_${plan.key}_monthly`)
    const result = await api.prices.list({ active: true, lookup_keys: keys, expand: ['data.product'] })
    for (const [i, plan] of app.plans.entries()) {
      const price = result.data.find(row => row.lookup_key === keys[i])
      const product = price?.product
      if (!price?.livemode || price.currency !== 'usd' || price.unit_amount !== plan.cents
        || price.recurring?.interval !== 'month' || price.recurring.interval_count !== 1
        || price.recurring.usage_type !== 'licensed' || !product || typeof product === 'string'
        || product.deleted || !product.active || product.metadata.hq_monthly !== keys[i]) {
        console.error('Missing or mismatched live price for', app.name, plan.label)
        return false
      }
      const coupon = await api.coupons.retrieve(`hq_stacks_v1_${product.id}`, { expand: ['applies_to'] })
      if (!coupon.livemode || !coupon.valid || coupon.percent_off !== percentOff
        || coupon.duration !== 'repeating' || coupon.duration_in_months !== months
        || coupon.applies_to?.products.length !== 1 || coupon.applies_to.products[0] !== product.id) {
        console.error('Mismatched live coupon for', app.name, plan.label)
        return false
      }
      checked++
    }
  }
  console.log(`Verified ${checked} live monthly prices and their product-specific coupons.`)
  return checked > 0
}

if (!await check().catch(() => false)) {
  console.error('Could not verify the live bundle catalog. Check the restricted credential and Stripe configuration.')
  process.exitCode = 1
}
