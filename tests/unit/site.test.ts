import { catalog } from '../../resources/data/bundle'
import { describe, expect, it } from 'bun:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fannedProducts, listedProducts, principles, products, site, stacksEnv, structuredData } from '../../resources/data/site'

const root = join(import.meta.dir, '../..')

describe('site data', () => {
  it('lists each product once, with its source repository', () => {
    expect(new Set(products.map(product => product.slug)).size).toBe(products.length)

    for (const product of products) {
      expect(product.url).toBe(`https://${product.host}`)
      // The repository is named after the product, which for HQ.support is
      // its domain, so only the organization is fixed.
      if (product.slug === 'reportshq')
        expect(product.repo).toBe('https://github.com/stacksjs/reportshq')
      else
        expect(product.repo).toMatch(new RegExp(`^${site.github}/[a-z.]+$`))
      expect(product.color).toMatch(/^#[0-9a-f]{6}$/)
      expect(product.icon).toMatch(/^i-hugeicons-/)
    }
  })

  it('covers the full plan catalog and the free project manager', () => {
    expect(products.map(p => p.name).sort()).toEqual([...catalog.map(p => p.name), 'ProjectsHQ'].sort())
  })

  it('links each paid product to its first monthly plan', () => {
    for (const app of catalog) {
      const card = listedProducts.find(entry => entry.name === app.name)
      expect(card?.estimate).toBe(`/?${app.slug}=${app.plans[0]!.key}#bundle`)
    }
    expect(listedProducts.find(entry => entry.slug === 'projectshq')?.monthly).toBe('Free')
  })

  it('links all product cards, search results and the machine-readable directory to the public sites', () => {
    const directory = readFileSync(join(root, 'public/llms.txt'), 'utf8')
    const graph = JSON.parse(structuredData())['@graph']
    for (const product of listedProducts) {
      expect(product.href).toBe(product.url)
      expect(product.label).toBe(product.host)
      expect(directory).toContain(`[${product.name}](${product.url})`)
      expect(graph.find((entry: { name: string }) => entry.name === product.name)?.url).toBe(product.url)
    }
  })

  it('has a screenshot on disk for each advertised preview and every hero image', () => {
    for (const product of [...products.filter(item => item.shot), ...fannedProducts])
      for (const width of [640, 1200])
        expect(existsSync(join(root, 'public/images/products', `${product.slug}-${width}.webp`))).toBe(true)
  })

  it('names only keys that buddy new writes into a new app', () => {
    const example = readFileSync(join(root, '.env.example'), 'utf8')

    for (const line of stacksEnv)
      expect(example).toContain(`${line.key}=`)
  })

  it('emits structured data that parses and covers every product', () => {
    const graph = JSON.parse(structuredData())['@graph']

    expect(graph).toHaveLength(products.length + 1)
    expect(graph[0]['@type']).toBe('Organization')
  })
})

describe('copy', () => {
  // The dash characters are built from code points so this file passes its
  // own check.
  const dashes = new RegExp(`[${String.fromCharCode(0x2013)}${String.fromCharCode(0x2014)}]`)

  it('uses no em or en dashes in the data module', () => {
    const strings = [
      site.title,
      site.description,
      ...products.flatMap(product => [product.category, product.headline, product.description, product.shot ?? '']),
      ...principles.flatMap(principle => [principle.title, principle.body]),
    ]

    for (const text of strings)
      expect(text).not.toMatch(dashes)
  })

  it('uses no em or en dashes in any template', () => {
    const templates = (dir: string): string[] => readdirSync(join(root, dir), { withFileTypes: true }).flatMap(entry =>
      entry.isDirectory() ? templates(join(dir, entry.name)) : entry.name.endsWith('.stx') ? [join(dir, entry.name)] : [])

    for (const file of templates('resources/views').concat(templates('resources/components'), templates('resources/partials')))
      expect(readFileSync(join(root, file), 'utf8')).not.toMatch(dashes)
  })
})
