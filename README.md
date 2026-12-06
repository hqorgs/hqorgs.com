<p align="center">
  <a href="https://hqorgs.com"><img src="./public/images/logos/hqorgs-mark.svg" alt="HQ Orgs" width="88" height="88"></a>
</p>

# hqorgs.com

The website for [HQ Orgs](https://hqorgs.com): one page that introduces the seven
products in the [hqorgs](https://github.com/hqorgs) organization: BugHQ, LogHQ,
StatusHQ, AnalyticsHQ, CommsHQ, HQ.support and MapsHQ. A [Stacks](https://stacksjs.com) application.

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
