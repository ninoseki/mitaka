import * as v from 'valibot'

import { URLScan } from '~/scanner'
import { OptionsSchema } from '~/schemas'

describe('URLScan', function () {
  const subject = new URLScan()

  afterEach(function () {
    vi.unstubAllGlobals()
  })

  it('should support ip, domain and url', function () {
    expect(subject.supportedTypes).toEqual(['ip', 'domain', 'url'])
  })

  describe('when apiKey is undefined', function () {
    it('should return an error', async function () {
      const options = v.parse(OptionsSchema, {})
      const res = await subject.scanByURL('http://example.com', options)
      expect(res._unsafeUnwrapErr()).toBe('Please set your urlscan.io API key via the option.')
    })
  })

  describe('when apiKey is set', function () {
    it('should use the apiKey and visibility from options', async function () {
      const fetchMock = vi.fn<typeof fetch>(async () =>
        Response.json({ result: 'https://urlscan.io/result/dummy/' }),
      )
      vi.stubGlobal('fetch', fetchMock)

      const options = v.parse(OptionsSchema, {
        urlscanAPIKey: 'dummy',
        urlscanVisibility: 'private',
      })
      const res = await subject.scanByURL('http://example.com', options)
      expect(res._unsafeUnwrap()).toBe('https://urlscan.io/result/dummy/loading')

      const init = fetchMock.mock.calls[0]![1]!
      expect((init.headers as Record<string, string>)['API-KEY']).toBe('dummy')
      expect(JSON.parse(init.body as string).visibility).toBe('private')
    })
  })
})
