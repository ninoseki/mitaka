import * as v from 'valibot'

import { VirusTotal } from '~/scanner'
import { OptionsSchema } from '~/schemas'

describe('VirusTotal', function () {
  const subject = new VirusTotal()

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
      expect(res._unsafeUnwrapErr()).toBe('Please set your VirusTotal API key via the option.')
    })
  })

  describe('when apiKey is set', function () {
    it('should use the apiKey from options', async function () {
      const fetchMock = vi.fn<typeof fetch>(async () =>
        Response.json({ data: { id: 'u-abc-123', type: 'analysis' } }),
      )
      vi.stubGlobal('fetch', fetchMock)

      const options = v.parse(OptionsSchema, { virusTotalAPIKey: 'dummy' })
      const res = await subject.scanByURL('http://example.com', options)
      expect(res._unsafeUnwrap()).toBe('https://www.virustotal.com/gui/url/abc/details')

      const init = fetchMock.mock.calls[0]![1]!
      expect((init.headers as Record<string, string>)['x-apikey']).toBe('dummy')
    })
  })
})
