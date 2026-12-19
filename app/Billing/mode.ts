// No request parameter or link can switch environments. A test key in production
// (or a live key on a developer machine) must never be treated as ready.
export function billingMode(env: Record<string, string | undefined> = process.env) {
  const key = env.HQ_BUNDLE_STRIPE_KEY || ''
  if (env.APP_ENV === 'production' && /^(rk|sk)_live_/.test(key))
    return 'live'
  if (env.APP_ENV === 'development' && env.NODE_ENV !== 'production' && /^(rk|sk)_test_/.test(key))
    return 'test'
  return undefined
}
