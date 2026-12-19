// Monthly base prices in USD cents. Each app can contribute one paid plan.
// The same catalog validates Stripe subscriptions and the public estimate.
export const percentOff = 20
export const months = 12
export const minimumApps = 2

function app(slug: string, name: string, prices: Record<string, number>, availability?: 'preview') {
  const plans = Object.entries(prices).map(([label, cents]) => ({
    key: label.toLowerCase().replaceAll(' ', '_'),
    label,
    cents,
  }))
  return { slug, name, plans, preview: availability === 'preview' }
}

export const catalog = [
  app('bughq', 'BugHQ', { Pro: 1900 }),
  app('loghq', 'LogHQ', { Pro: 1900 }),
  app('statushq', 'StatusHQ', { Pro: 900 }),
  app('analyticshq', 'AnalyticsHQ', { Pro: 1900 }),
  app('commshq', 'CommsHQ', { Creator: 2900, Business: 9900 }),
  app('supporthq', 'HQ.support', { Starter: 4900, Growth: 19900, Enterprise: 99900 }),
  app('mapshq', 'MapsHQ', { Pro: 2900, Business: 19900 }),
  app('infrahq', 'InfraHQ', { Pro: 2900, Team: 7900, Scale: 24900 }, 'preview'),
  app('storagehq', 'StorageHQ', { Pro: 1900, 'Team Studio': 5900, Scale: 19900 }, 'preview'),
  app('searchhq', 'SearchHQ', { Hobby: 1900, Pro: 2900, Business: 9900 }),
  app('reportshq', 'ReportsHQ', { Hobby: 900, Pro: 4900 }),
]

function usd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}

export function quoteBundle(selection: Record<string, unknown>) {
  const lines: string[] = []
  let subtotal = 0
  const options = catalog.map(({ slug, name, plans, preview }) => {
    const choices = plans.map(({ key, label, cents }) => {
      const selected = selection[slug] === key
      if (selected) {
        subtotal += cents
        lines.push(`${name} ${label}`)
      }
      return { key, title: `${label} · ${usd(cents)}`, selected }
    })
    return { slug, name, choices, preview }
  })
  const eligible = lines.length >= minimumApps
  const savings = eligible ? Math.round(subtotal * percentOff / 100) : 0
  return {
    options,
    eligible,
    selection: lines.join(', '),
    count: lines.length,
    firstYearSavings: usd(savings * months),
    subtotal: usd(subtotal),
    savings: usd(savings),
    total: usd(subtotal - savings),
  }
}
