import type { CloudConfig } from '@stacksjs/types'
import type { CloudConfig as TsCloudConfig } from '@stacksjs/ts-cloud'
import { env } from '@stacksjs/env'

const hqHost = { host: '184.197.11.148', user: 'ubuntu', sudo: true }
const APP_SLUG = 'hqorgs'
const APP_DOMAIN = env.APP_DOMAIN || 'hqorgs.com'
const DATA_DIR = `/var/lib/${APP_SLUG}`

/**
 * Safe application cloud defaults.
 *
 * Set APP_DOMAIN and provider credentials before the first deploy. Use
 * `cloud.attachTo` only when this app is intentionally joining a server owned
 * by another ts-cloud project.
 */
export const tsCloud: TsCloudConfig = {
  project: {
    name: APP_SLUG,
    slug: APP_SLUG,
    region: 'us-east-1',
  },

  stateDir: 'storage/cloud',

  // A tenant on the shared HQ Graviton4 r8g.xlarge box (`hq-production-app`).
  cloud: {
    provider: 'ssh',
    attachTo: 'hq',
  },

  ssh: {
    hosts: [hqHost],
    hostKey: 'accept-new',
  },

  mode: 'server',

  environments: {
    production: {
      type: 'production',
      deployBranch: 'main',
      region: 'us-east-1',
      variables: {
        APP_ENV: 'production',
        NODE_ENV: 'production',
        LOG_LEVEL: 'info',
      },
    },
  },

  infrastructure: {
    // hqorgs.com is registered at Porkbun, which also hosts its zone. The
    // deploy writes the apex and www records there from the sites below, with
    // PORKBUN_API_KEY and PORKBUN_SECRET_KEY from the environment.
    dns: {
      provider: 'cloudflare',
      domain: 'hqorgs.com',
    },

    compute: {
      instances: 1,
      size: 'small',
      disk: {
        size: 20,
        type: 'ssd',
        encrypted: true,
      },
      webServer: 'rpx',
      proxy: {
        engine: 'rpx',
        // This tenant's own certificates, not the box's fallback.
        onDemandTls: true,
      },
    },
  },

  sites: {
    /**
     * The stx site. The database and the migration differ's snapshot live
     * outside the atomic release directories, so a deploy never swaps them
     * out from under the service or re-proposes finished migrations.
     */
    main: {
      root: '.',
      path: '/',
      domain: APP_DOMAIN,
      start: 'bun --smol node_modules/@stacksjs/buddy/dist/serve-entry.js',
      // Picked from a live `ss -lntp` on the box: nothing held 3560 to 3569.
      port: 3560,
      scheduler: false,
      memoryHigh: '128M',
      memoryMax: '256M',
      preStart: [
        'bun install --frozen-lockfile',
        `mkdir -p ${DATA_DIR}/db-snapshot`,
        'bun node_modules/@stacksjs/buddy/dist/cli.js migrate',
      ],
      env: {
        HOST: '127.0.0.1',
        APP_ENV: 'production',
        NODE_ENV: 'production',
        APP_NAME: 'HQ Orgs',
        APP_URL: APP_DOMAIN,
        APP_KEY: env.APP_KEY || '',
        PORT_API: '3568',
        API_URL: 'http://127.0.0.1:3568',
        // A marketing site: no sign-in pages, dashboard or storefront.
        STACKS_DEFAULT_ROUTES: 'none',
        DB_CONNECTION: 'postgres',
        DB_HOST: '127.0.0.1',
        DB_PORT: '5432',
        DB_DATABASE: 'hqorgs',
        DB_USERNAME: 'hqorgs',
        DB_SNAPSHOT_PATH: `${DATA_DIR}/db-snapshot`,
      },
    },

    // People type it. A redirect, so one host stays canonical.
    wwwMain: {
      domain: `www.${APP_DOMAIN}`,
      redirect: `https://${APP_DOMAIN}`,
    },

    // The API. No `domain`, so the gateway never routes to it; it is reached
    // only through the site's same-origin proxy.
    api: {
      root: '.',
      start: 'bun --smol node_modules/@stacksjs/actions/dist/serve/api.js',
      port: 3568,
      memoryHigh: '96M',
      memoryMax: '192M',
      preStart: ['bun install --frozen-lockfile'],
      env: {
        HOST: '127.0.0.1',
        APP_ENV: 'production',
        NODE_ENV: 'production',
        APP_NAME: 'HQ Orgs',
        APP_URL: APP_DOMAIN,
        APP_KEY: env.APP_KEY || '',
        STACKS_DEFAULT_ROUTES: 'none',
        DB_CONNECTION: 'postgres',
        DB_HOST: '127.0.0.1',
        DB_PORT: '5432',
        DB_DATABASE: 'hqorgs',
        DB_USERNAME: 'hqorgs',
      },
    },
  },
}

const config: CloudConfig = {}

export default config
