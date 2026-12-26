import * as v from 'valibot'

import { requestJSON } from '~/scanner/request'

const Schema = v.object({ result: v.string() })
const ErrorSchema = v.object({ message: v.string() })
const getErrorMessage = (data: unknown) => {
  const parsed = v.safeParse(ErrorSchema, data)
  return parsed.success ? parsed.output.message : undefined
}
const url = 'https://example.com/api'

function mockFetch(impl: () => Promise<Response>) {
  vi.stubGlobal('fetch', vi.fn(impl))
}

describe('requestJSON', function () {
  afterEach(function () {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('should return parsed data on success', async function () {
    mockFetch(async () => Response.json({ result: 'ok' }))
    await expect(requestJSON(url, {}, Schema, getErrorMessage)).resolves.toEqual({
      result: 'ok',
    })
  })

  it('should pass a timeout signal', async function () {
    mockFetch(async () => Response.json({ result: 'ok' }))
    await requestJSON(url, {}, Schema, getErrorMessage)
    const init = vi.mocked(fetch).mock.calls[0]![1]!
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })

  it('should use the error message from the error response', async function () {
    mockFetch(async () => Response.json({ message: 'Invalid API key' }, { status: 401 }))
    await expect(requestJSON(url, {}, Schema, getErrorMessage)).rejects.toThrow('Invalid API key')
  })

  it('should fall back to the status for a non-JSON error body', async function () {
    mockFetch(
      async () =>
        new Response('<html>Bad Gateway</html>', { status: 502, statusText: 'Bad Gateway' }),
    )
    await expect(requestJSON(url, {}, Schema, getErrorMessage)).rejects.toThrow('502 Bad Gateway')
  })

  it('should fall back to the status for an unexpected error body', async function () {
    mockFetch(async () => Response.json({ foo: 'bar' }, { status: 429, statusText: '' }))
    await expect(requestJSON(url, {}, Schema, getErrorMessage)).rejects.toThrow('429')
  })

  it('should reject an unexpected success body', async function () {
    mockFetch(async () => Response.json({ foo: 'bar' }))
    await expect(requestJSON(url, {}, Schema, getErrorMessage)).rejects.toThrow(
      'Unexpected response from example.com',
    )
  })

  it('should report a timeout', async function () {
    const controller = new AbortController()
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(controller.signal)
    mockFetch(async () => {
      controller.abort()
      throw new DOMException('The operation timed out.', 'TimeoutError')
    })
    await expect(requestJSON(url, {}, Schema, getErrorMessage)).rejects.toThrow(
      'Request to example.com timed out',
    )
  })

  it('should report a timeout while reading the body', async function () {
    const controller = new AbortController()
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(controller.signal)
    mockFetch(async () => {
      const res = Response.json({ result: 'ok' })
      vi.spyOn(res, 'json').mockImplementation(async () => {
        controller.abort()
        throw new DOMException('The operation was aborted.', 'AbortError')
      })
      return res
    })
    await expect(requestJSON(url, {}, Schema, getErrorMessage)).rejects.toThrow(
      'Request to example.com timed out',
    )
  })
})
