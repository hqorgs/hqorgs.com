import { catalog } from './bundle'

/**
 * Everything the site says about itself and about the products.
 *
 * One module, so a product's name, address and description are written once
 * and the nav, the product grid, the closing list, the footer and the JSON-LD
 * all read the same line. Each description is the product's own claim about
 * itself, taken from its site and README in December 2026; nothing here is a
 * number or a promise the product does not make.
 */

export const site = {
  name: 'HQ Orgs',
  host: 'hqorgs.com',
  url: 'https://hqorgs.com',
  github: 'https://github.com/hqorgs',
  title: 'HQ Orgs - Tools for building and running software',
  description: 'Explore 12 tools for project planning, monitoring, analytics, reporting, search, campaigns, support and infrastructure. Compare monthly Stacks bundle savings.',
}

export interface Product {
  /** Lowercase handle: the repository name and the image file name. */
  slug: string
  name: string
  /** The job it does, in two or three words. */
  category: string
  /** The product's own headline. */
  headline: string
  description: string
  host: string
  url: string
  repo: string
  /** The product's brand color, used for its tile and its card's tint. */
  color: string
  icon: string
  /** Screenshot alt text: what is on screen, not what the product is. */
  shot?: string
  /** Set when the whole repository is under one license a URL can name. */
  license?: string
  /** Set while the product has no public site yet: its links go to the repository. */
  soon?: true
}

/** Where a product's card and list entry lead: its site, or its repository until it has one. */
export function linkFor(product: Product): string {
  return product.soon ? product.repo : product.url
}

/** The words on that link. */
export function labelFor(product: Product): string {
  return product.soon ? 'In development' : product.host
}

const MIT = 'https://opensource.org/license/mit'

export const products: Product[] = [
  {
    slug: 'bughq',
    name: 'BugHQ',
    category: 'Error tracking',
    headline: 'See who a bug affects.',
    description: 'Captures production errors from browsers, servers, mobile and desktop apps, folds duplicates into one issue, and shows who it affects.',
    host: 'bughq.org',
    url: 'https://bughq.org',
    repo: 'https://github.com/hqorgs/bughq',
    color: '#e11d48',
    icon: 'i-hugeicons-bug-01',
    shot: 'The BugHQ home page, with a code sample that initializes the SDK',
    license: MIT,
  },
  {
    slug: 'loghq',
    name: 'LogHQ',
    category: 'Log management',
    headline: 'Follow a request across services.',
    description: 'Ship structured logs from anything that can make an HTTP request, then search, filter and correlate them by trace and request.',
    host: 'loghq.org',
    url: 'https://loghq.org',
    repo: 'https://github.com/hqorgs/loghq',
    color: '#047857',
    icon: 'i-hugeicons-file-search',
    shot: 'The LogHQ home page',
    license: MIT,
  },
  {
    slug: 'statushq',
    name: 'StatusHQ',
    category: 'Uptime and status pages',
    headline: 'An open status page and uptime monitor.',
    description: 'Checks HTTP, TLS certificates, DNS records, domain expiry, heartbeats and ports, and publishes the result on a status page.',
    host: 'statushq.org',
    url: 'https://statushq.org',
    repo: 'https://github.com/hqorgs/statushq',
    color: '#2563eb',
    icon: 'i-hugeicons-activity-01',
    shot: 'The StatusHQ home page',
    license: MIT,
  },
  {
    slug: 'analyticshq',
    name: 'AnalyticsHQ',
    category: 'Web analytics',
    headline: 'Privacy-first web analytics.',
    description: 'Visitors, pages, sources and custom events from one small script, stored in Postgres you control.',
    host: 'analyticshq.org',
    url: 'https://analyticshq.org',
    repo: 'https://github.com/hqorgs/analyticshq',
    color: '#059669',
    icon: 'i-hugeicons-analytics-01',
    shot: 'The AnalyticsHQ home page',
    license: MIT,
  },
  {
    slug: 'commshq',
    name: 'CommsHQ',
    category: 'Audience and campaigns',
    headline: 'Grow an audience worth knowing.',
    description: 'Email and SMS campaigns, automation journeys, publishing and commerce signals in one workspace for creators.',
    host: 'commshq.org',
    url: 'https://commshq.org',
    repo: 'https://github.com/hqorgs/commshq',
    color: '#c73e2c',
    icon: 'i-hugeicons-megaphone-01',
    shot: 'The CommsHQ home page, with a photograph of a mailer, a notebook and a phone',
    license: MIT,
  },
  {
    // Open core: the core is MIT, so no single license names the repository.
    slug: 'hq-support',
    name: 'HQ.support',
    category: 'Customer support',
    headline: 'Customer support you can run yourself.',
    description: 'A shared inbox, an embeddable messenger, tickets and grounded knowledge. Self-host the MIT core or run a hosted workspace.',
    host: 'hq.support',
    url: 'https://hq.support',
    repo: 'https://github.com/hqorgs/hq.support',
    color: '#126d60',
    icon: 'i-hugeicons-customer-support',
    shot: 'The HQ.support home page',
  },
  {
    slug: 'mapshq',
    name: 'MapsHQ',
    category: 'Address search and geocoding',
    headline: 'Find any address as it is typed.',
    description: 'A typeahead and geocoding API for North America and Europe, built on open address data.',
    host: 'mapshq.org',
    url: 'https://mapshq.org',
    repo: 'https://github.com/hqorgs/mapshq',
    color: '#0d7377',
    icon: 'i-hugeicons-location-01',
    shot: 'The MapsHQ home page',
    license: MIT,
  },
  {
    slug: 'infrahq',
    soon: true,
    name: 'InfraHQ',
    category: 'Multi-cloud monitoring',
    headline: 'Track costs across clouds.',
    description: 'See compute, databases, buckets and security findings across AWS, Google Cloud and Hetzner alongside monthly spend.',
    host: 'infrahq.org',
    url: 'https://infrahq.org',
    repo: 'https://github.com/hqorgs/infrahq',
    color: '#d97706',
    icon: 'i-hugeicons-server-stack-01',
    license: MIT,
  },
  {
    slug: 'storagehq',
    soon: true,
    name: 'StorageHQ',
    category: 'Buckets and media CDN',
    headline: 'Manage storage and deliver media.',
    description: 'Browse buckets across S3, Google Cloud, Hetzner, R2 and Backblaze B2. Transform images and video through cdnhq.org.',
    host: 'storagehq.org',
    url: 'https://storagehq.org',
    repo: 'https://github.com/hqorgs/storagehq',
    color: '#0284c7',
    icon: 'i-hugeicons-folder-02',
    license: MIT,
  },
  {
    slug: 'searchhq',
    name: 'SearchHQ',
    category: 'Search infrastructure',
    headline: 'Run search in your cloud.',
    description: 'Provision a search cluster and query it directly with your existing Typesense or Meilisearch client.',
    host: 'searchhq.org',
    url: 'https://searchhq.org',
    repo: 'https://github.com/hqorgs/searchhq',
    color: '#7c3aed',
    icon: 'i-hugeicons-search-01',
  },
  {
    slug: 'reportshq',
    name: 'ReportsHQ',
    category: 'Embedded reporting',
    headline: 'Build reports inside your app.',
    description: 'Choose which models and columns to expose, then render charts and export rows directly from your database in Stacks or Laravel.',
    host: 'reportshq.org',
    url: 'https://reportshq.org',
    repo: 'https://github.com/stacksjs/reportshq',
    color: '#0369a1',
    icon: 'i-hugeicons-chart-bar-line',
  },
  {
    slug: 'projectshq',
    name: 'ProjectsHQ',
    category: 'Project planning',
    headline: 'Plan work alongside GitHub Issues.',
    description: 'Organize work on Kanban boards, plan sprints and map milestones on a timeline. Sync changes with GitHub in both directions.',
    host: 'projectshq.org',
    url: 'https://projectshq.org',
    repo: 'https://github.com/hqorgs/projectshq',
    color: '#0f766e',
    icon: 'i-hugeicons-task-01',
  },
]

export interface Principle {
  icon: string
  title: string
  body: string
}

export const principles: Principle[] = [
  {
    icon: 'i-hugeicons-puzzle',
    title: 'Separate by design',
    body: 'Every product has its own accounts, keys and plans. Nothing asks you to adopt the others.',
  },
  {
    icon: 'i-hugeicons-server-stack-01',
    title: 'Yours to host',
    body: 'Each repository deploys to a server you own, with your data in a database you control.',
  },
  {
    icon: 'i-hugeicons-source-code',
    title: 'Source and licensing',
    body: 'Follow each source link for licensing and contributions. HQ.support has an MIT core, and ReportsHQ offers offline licences.',
  },
]

/**
 * The keys a new Stacks app is scaffolded with, exactly as `buddy new` writes
 * them into `.env`. Shown on the page as a code sample, so it is data.
 */
export const stacksEnv: { key: string, product: string }[] = [
  { key: 'BUGHQ_KEY', product: 'BugHQ' },
  { key: 'LOGHQ_KEY', product: 'LogHQ' },
  { key: 'ANALYTICSHQ_SITE_ID', product: 'AnalyticsHQ' },
  { key: 'STATUSHQ_KEY', product: 'StatusHQ' },
  { key: 'SUPPORTHQ_KEY', product: 'HQ.support' },
  { key: 'COMMSHQ_KEY', product: 'CommsHQ' },
  { key: 'MAPSHQ_KEY', product: 'MapsHQ' },
]

/** Organization and product markup for search engines, as one JSON-LD graph (memoised once at module load). */
let cachedStructuredData: string | null = null
export function structuredData(): string {
  if (cachedStructuredData !== null)
    return cachedStructuredData
  cachedStructuredData = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${site.url}/#org`,
        'name': site.name,
        'url': site.url,
        'logo': `${site.url}/images/logos/hqorgs-mark.svg`,
        'sameAs': [site.github],
      },
      ...products.map(product => ({
        '@type': 'SoftwareApplication',
        'name': product.name,
        'applicationCategory': 'DeveloperApplication',
        'operatingSystem': 'Web',
        'description': product.description,
        'url': linkFor(product),
        ...(product.license ? { license: product.license } : {}),
        'publisher': { '@id': `${site.url}/#org` },
      })),
    ],
  })
  return cachedStructuredData
}

/** Pre-resolved product directory and .env sample so SSR never rebuilds them per request. */
export const listedProducts = products.map((product) => {
  const app = catalog.find(entry => entry.name === product.name)
  const first = app?.plans[0]
  return {
    ...product,
    href: linkFor(product),
    label: labelFor(product),
    estimate: app && first ? `/?${app.slug}=${first.key}#bundle` : '',
    monthly: first ? `From $${first.cents / 100}/mo` : 'Free',
  }
})
export const fannedProducts = [products[4], products[2], products[0]]
export const stacksEnvLines = stacksEnv.map(line => `<span class="key">${line.key}</span>=`).join('\n')
