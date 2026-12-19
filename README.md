<p align="center">
  <a href="https://hqorgs.com"><img src="./public/images/logos/hqorgs-mark.svg" alt="HQ Orgs" width="88" height="88"></a>
</p>

# hqorgs.com

The website for [HQ Orgs](https://hqorgs.com): a directory of open source tools and
a [monthly bundle calculator](https://hqorgs.com/#bundle) for Stacks teams.

## Activating a Stacks bundle

Run `buddy hq:connect bughq --bundle` in the Stacks project. With older Buddy
versions run `buddy hq:connect bughq` and select the bundle checkbox. One
successful connection to any participating hosted provider is enough. A
customer who has to sign in first should check the box on returning.

The provider emails a short-lived encrypted link to the signed-in account.
Only an explicit POST from the link checks subscriptions. Each issuer has
a separate 32-byte random hex `HQ_BUNDLE_SECRET` shared as
`HQ_BUNDLE_<SERVICE>` on this server. The fragment keeps the bearer proof
out of page requests. Neither the CLI nor the calculator receives it.

Set `HQ_BUNDLE_STRIPE_KEY` in the encrypted production environment. Scope
access to customers, subscriptions, invoices, prices and products for
reading, coupons for creation and retrieval, and subscription item updates.
Without live credentials the route rejects activation. Keep test data and
keys in a sandbox. Never copy a live key into a test fixture.

We match paid active monthly subscriptions by exact Stripe customer email
and check the catalog in `resources/data/bundle.ts`. Use price lookup keys
of the form `bughq_pro_monthly` or the exact product and tier name. The
same price, currency, billing interval and single licensed unit must match.
An ambiguous app, a free or offline plan, pending changes, usage and other
promotions cannot qualify. Eligibility is assessed at activation. Retry a
partial failure with the same link. Already discounted items keep their
dates, and an expired grant cannot renew on the same subscription item.

## How the site is put together

- `resources/data/site.ts`: every product's name, address, description and
  color, written once. The page, the footer and the JSON-LD all read it.
- `resources/views/index.stx`: the page. `resources/components` holds the
  navigation and footer, `resources/views/layouts/default.stx` the document.
- `public/assets/styles/site.css`: the whole design, as tokens that follow the
  operating system's light or dark setting.
- `public/images/products`: a screenshot of each product's live home page.
- `resources/brand`: the organization mark as a full-bleed SVG and a 1024px
  PNG, for avatars. `resources/icon.png` is the source `./buddy generate:images`
  builds the favicons from; `config/images.ts` describes the share cards.

## Deploying

A green push to `main` deploys: `CI` runs, then `Deploy` runs
`./buddy deploy --prod --yes`. `config/cloud.ts` describes the target, a tenant
on the shared Stacks server, and the DNS zone at Porkbun, so the deploy also
writes the `hqorgs.com` and `www` records and issues their certificates.

Every credential the deploy uses is committed, encrypted, in `.env.production`:
the SSH key the server trusts (`DEPLOY_SSH_KEY`), `HCLOUD_TOKEN`, the Porkbun
keys and `APP_KEY`. The repository holds one secret,
`DOTENV_PRIVATE_KEY_PRODUCTION` from `.env.keys`, which decrypts them. Change a
value with `./buddy env:set NAME --stdin --file .env.production` and push.

## Getting started

```bash
./buddy dev
```

`./buddy doctor` checks your setup if anything does not start.

## Everyday commands

| Command | What it does |
|---|---|
| `./buddy dev` | Start the development servers |
| `./buddy migrate` | Apply pending database migrations |
| `./buddy test` | Run the test suite |
| `./buddy typecheck` | Type check `app/`, `config/`, `resources/` and `routes/` |
| `./buddy lint` | Lint, and `./buddy lint:fix` to fix what can be fixed |
| `./buddy upgrade` | Move to the latest Stacks release |
| `./buddy list` | Every other command |

## Where things live

- `app/`, `resources/`, `routes/`, `database/`: your application.
- `config/`: every setting, one typed file per subsystem. System dependencies
  are declared in `config/deps.ts`, and `deps.yaml` is generated from it.
- `storage/framework/defaults`: the framework's default models, actions, views
  and routes. It is a gitignored link to `node_modules/@stacksjs/defaults`, so
  it upgrades with the `stacks` dependency. Override any default by creating the
  same path under `app/` or `resources/`, or run `./buddy publish:defaults` to
  commit a copy of the whole tree instead.

Read more at [stacksjs.com/docs](https://stacksjs.com/docs).

## Checking Stripe in a sandbox

With a dedicated sandbox key in `HQ_BUNDLE_SANDBOX_KEY`, run
`bun scripts/check-bundle.ts`. This creates a disposable customer using
Stripe's Visa test payment method and one monthly plan per priced app. It
checks the next invoice for each, retries activation, removes the customer
and coupons, and archives the products. It never runs during deployment.
