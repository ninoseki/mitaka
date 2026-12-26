import * as v from 'valibot'

import { HybridAnalysis } from '~/scanner'
import { OptionsSchema } from '~/schemas'

describe('HybridAnalysis', function () {
  const subject = new HybridAnalysis()

  afterEach(function () {
    vi.unstubAllGlobals()
  })

  it('should support url', function () {
    expect(subject.supportedTypes).toEqual(['url'])
  })

  describe('when apiKey is undefined', function () {
    it('should return an error', async function () {
      const options = v.parse(OptionsSchema, {})
      const res = await subject.scanByURL('http://example.com', options)
      expect(res._unsafeUnwrapErr()).toBe('Please set your HybridAnalysis API key via the option.')
    })
  })

  describe('when apiKey is set', function () {
    it('should use the apiKey from options', async function () {
      const fetchMock = vi.fn<typeof fetch>(async () => Response.json({ sha256: 'abc' }))
      vi.stubGlobal('fetch', fetchMock)

      const options = v.parse(OptionsSchema, { hybridAnalysisAPIKey: 'dummy' })
      const res = await subject.scanByURL('http://example.com', options)
      expect(res._unsafeUnwrap()).toBe('https://www.hybrid-analysis.com/sample/abc/')

      const init = fetchMock.mock.calls[0]![1]!
      expect((init.headers as Record<string, string>)['api-key']).toBe('dummy')
    })
  })
})
