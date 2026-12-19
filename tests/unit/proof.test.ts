import { expect, it } from 'bun:test'
import { verifiedInbox } from '../../app/Billing/proof'

// Produced by BugHQ's bundleLink('team@example.org', 'project', 'ab'.repeat(32), 1000).
const proof = 'bughq.T4y0hugvV99a59nOde7uH-8I6V0wpUkPSggjBIfA8_TECdivoF0jOJHiAu_WlM49d4bLXiMLymbf3GOKDa4qzJFSZKugJgTpdKVFXDDzFGoceVilIxVJtJok'
const env = { HQ_BUNDLE_BUGHQ: 'ab'.repeat(32), HQ_BUNDLE_LOGHQ: 'ab'.repeat(32) }

it('authenticates the issuer, body and 15-minute validity window', () => {
  expect(verifiedInbox(proof, env, 1001)).toBe('team@example.org')
  expect(verifiedInbox(proof, {}, 1001)).toBeUndefined()
  expect(verifiedInbox(proof.replace('bughq', 'loghq'), env, 1001)).toBeUndefined()
  expect(verifiedInbox(proof.slice(0, -5) + 'xxxxx', env, 1001)).toBeUndefined()
  expect(verifiedInbox(proof, env, 999)).toBeUndefined()
  expect(verifiedInbox(proof, env, 901000)).toBeUndefined()
  expect(verifiedInbox('team@example.org', env, 1001)).toBeUndefined()
})

it('requires a matching Stripe environment even for genuine links', async () => {
  const { billingMode } = await import('../../app/Billing/mode')
  const sandbox = { HQ_BUNDLE_STRIPE_KEY: 'sk_test_example' }
  const production = { HQ_BUNDLE_STRIPE_KEY: 'rk_live_example' }
  expect(billingMode({ ...sandbox, APP_ENV: 'development' })).toBe('test')
  expect(billingMode({ ...sandbox, APP_ENV: 'production' })).toBeUndefined()
  expect(billingMode({ ...production, APP_ENV: 'development' })).toBeUndefined()
  expect(billingMode({ ...production, APP_ENV: 'production' })).toBe('live')
  expect(billingMode({ APP_ENV: 'production' })).toBeUndefined()
})
