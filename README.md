<p align="center">
  <a href="https://hqorgs.com"><img src="./public/images/logos/hqorgs-mark.svg" alt="HQ Orgs" width="88" height="88"></a>
</p>

# hqorgs.com

The website for [HQ Orgs](https://hqorgs.com): a directory of open source tools and
a [monthly bundle calculator](https://hqorgs.com/#bundle) for Stacks teams.

## Fulfilling a Stacks bundle

The estimate carries no billing authority. A team requests a review at
`hi@stacksjs.com`. Use the same review for new and existing accounts.

1. Verify that the team controls a Stacks project. Check the existing verified
   deployment in HQ.support, or confirm the Stacks dependency and have the
   maintainer demonstrate control with a temporary review ID in the repository
   or deployment. Never request an API key, licence key or environment file.
2. Confirm billing authority through each account's verified contact. Check
   that the same team owns at least two distinct paid monthly apps and has
   no previous bundle or competing promotion. Free plans, ProjectsHQ, annual
   and custom plans, cloud spend, wallet credit and overage are excluded.
3. Confirm plan availability and start dates before promising a price. Use
   the actual active Stripe subscription IDs from one account. For a separately
   invoiced plan such as a ReportsHQ licence, verify the paid invoice yourself
   and use its reference. Never count an estimate as a paid invoice. If a
   product has no billing path yet, leave it out until one is arranged.
4. Store the review in a private JSON file outside the repository. Record
   verification evidence, the approved apps and dates in the private case.
   Use an opaque review ID. It goes into Stripe metadata.

```json
{
  "review": "HQ-123",
  "email": "owner@example.org",
  "plans": [
    { "app": "bughq", "plan": "pro", "subscription": "sub_example1" },
    { "app": "statushq", "plan": "pro", "subscription": "sub_example2" },
    { "app": "reportshq", "plan": "hobby", "invoice": "INV-123" }
  ]
}
```

Use `STRIPE_SECRET_KEY` from the operator environment. Keep credentials out
of the review and the public site. Run a preview first, then the matching
apply command only after verification.

```sh
bun scripts/bundle.ts /private/review.json
bun scripts/bundle.ts /private/sandbox-review.json --apply-test
bun scripts/bundle.ts /private/review.json --apply-live
```

The command checks account email, plan identity, price, quantity, billing
interval, mode and existing discounts. It applies a product-restricted
20% coupon to each approved base item for 12 months from approval, with
no proration. Eligibility is assessed at approval. Each app keeps its
own renewal date. Check the next invoice preview for each subscription
and apply the listed manual amounts to separate invoices for the same
term. The command never collects payment, issues licences or emails users.

Stripe updates are separate operations. After a partial failure, inspect
the affected items and rerun the same review. Already marked items are
skipped. Resolve conflicts before retrying. Never clear a prior discount
or marker to make a review pass.

Update `resources/data/bundle.ts` when monthly plan prices change. The
public estimate and the billing checks use the same catalog.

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
