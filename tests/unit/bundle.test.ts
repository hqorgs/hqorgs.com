import { describe, expect, it } from 'bun:test'
import { quoteBundle } from '../../resources/data/bundle'

describe('Stacks monthly bundle', () => {
  it('calculates the combined monthly fee and names the selected plans', () => {
    const quote = quoteBundle({ bughq: 'pro', statushq: 'pro' })
    expect(quote.subtotal).toBe('$28.00')
    expect(quote.savings).toBe('$5.60')
    expect(quote.total).toBe('$22.40')
    expect(quote.count).toBe(2)
    expect(quote.firstYearSavings).toBe('$67.20')
    expect(quote.selection).toContain('BugHQ Pro')
    expect(quote.selection).toContain('StatusHQ Pro')
  })
})

it('ignores unlisted plans, repeated choices, unsupported products and supplied amounts', () => {
  const quote = quoteBundle({ bughq: 'pro', loghq: ['pro', 'pro'], statushq: 'yearly', projectshq: 'pro', total: 1, percentOff: 100 })
  expect(quote.total).toBe('$19.00')
  expect(quote.savings).toBe('$0.00')
  expect(quote.eligible).toBe(false)
  expect(quote.count).toBe(1)
  expect(quote.firstYearSavings).toBe('$0.00')
})

it('estimates monthly rates for ReportsHQ and StorageHQ without counting free plans or usage', () => {
  const quote = quoteBundle({ reportshq: 'hobby', searchhq: 'free', storagehq: 'team_studio', mapshq: 'overage' })
  expect(quote.total).toBe('$54.40')
  expect(quote.options).toHaveLength(11)
  expect(quote.options.filter(option => option.preview).map(option => option.slug)).toEqual(['infrahq', 'storagehq'])
  expect(quoteBundle({ reportshq: 'offline', storagehq: 'team_studio' }).eligible).toBe(false)
})

it('includes fixed-price HQ.support Enterprise but excludes negotiated CommsHQ Enterprise', () => {
  const quote = quoteBundle({ supporthq: 'enterprise', commshq: 'enterprise', statushq: 'pro' })
  expect(quote.subtotal).toBe('$1008.00')
  expect(quote.total).toBe('$806.40')
})
