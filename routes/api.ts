import { response, route } from '@stacksjs/router'

/**
 * This file is the entry point for your application's API routes.
 * The routes defined here are automatically registered. Last but
 * not least, you may also create any other `routes/*.ts` files.
 *
 * Every route in this file is mounted under `/api`. The prefix comes from
 * the `'api'` key in `app/Routes.ts` and lines up with the path the dev
 * proxy forwards (`/api/*`), so `route.get('/hello', ...)` below answers
 * `GET /api/hello`. Paths at the document root belong in a route file
 * whose registry entry sets `prefix: ''`.
 *
 * Framework routes (auth, dashboard, commerce, CMS, etc.) are loaded
 * automatically from storage/framework/defaults/routes/dashboard.ts.
 * You do NOT need to define them here — only add your own custom routes.
 *
 * @see https://docs.stacksjs.com/routing
 */

// Your custom routes go here. This one answers `GET /api/hello`:
route.get('/hello', () => response.text('hello world'))

// `/coming-soon` is served as an STX view from
// `storage/framework/defaults/resources/views/coming-soon.stx`. The
// view auto-resolves through stx-serve, so no route registration is
// needed here. To activate the holding page across the whole app:
//
//   ./buddy coming-soon [--secret=my-magic-token]
//
// Launch the site with `./buddy launch`. Maintenance mode (503 page,
// distinct cookie + state file) is the separate `./buddy down` /
// `./buddy up` pair.

// The short-lived inbox capability authorizes this POST. GETs, including mail previews,
// cannot grant discounts. No cookies, project keys or submitted subscription IDs are used.
route.post('/bundle/activate', async (request: any) => {
  const reply = (status: number, data: object) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
  const { verifiedInbox } = await import('../app/Billing/proof')
  const inbox = verifiedInbox(request.jsonBody?.proof)
  if (!inbox)
    return reply(403, { error: 'invalid' })
  const key = process.env.HQ_BUNDLE_STRIPE_KEY
  const { billingMode } = await import('../app/Billing/mode')
  const mode = billingMode()
  if (!key || !mode)
    return reply(503, { error: 'unavailable' })
  try {
    const { default: Stripe } = await import('stripe')
    const { fulfill } = await import('../app/Billing/bundle')
    return reply(200, await fulfill(inbox, new Stripe(key, { maxNetworkRetries: 2 }), mode))
  }
  catch {
    return reply(503, { error: 'retry' })
  }
}).skipCsrf().rateLimit(10, 'minute')
