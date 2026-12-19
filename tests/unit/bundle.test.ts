import { describe, expect, it } from 'bun:test'
import { quoteBundle } from '../../resources/data/bundle'

describe('Stacks monthly bundle', () => {
  it('calculates the combined monthly fee and prepares a private request', () => {
    const quote = quoteBundle({ bughq: 'pro', statushq: 'pro' })
    expect(quote.subtotal).toBe('$28.00')
    expect(quote.savings).toBe('$5.60')
    expect(quote.total).toBe('$22.40')
    expect(decodeURIComponent(quote.request)).toContain('BugHQ Pro')
    expect(decodeURIComponent(quote.request)).toContain('StatusHQ Pro')
  })
})

it('ignores unlisted plans, repeated choices, unsupported products and supplied amounts', () => {
  const quote = quoteBundle({ bughq: 'pro', loghq: ['pro', 'pro'], statushq: 'yearly', projectshq: 'pro', total: 1, percentOff: 100 })
  expect(quote.total).toBe('$19.00')
  expect(quote.savings).toBe('$0.00')
  expect(quote.request).toBe('')
})

it('includes offline licences and quotes, without counting free plans or usage', () => {
  const quote = quoteBundle({ reportshq: 'hobby', searchhq: 'free', storagehq: 'team_studio', mapshq: 'overage' })
  expect(quote.total).toBe('$54.40')
  expect(quote.options).toHaveLength(11)
})
