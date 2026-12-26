import * as v from 'valibot'

export const REQUEST_TIMEOUT_MS = 15_000

// make a request and parse the JSON response with the schema
// throws an Error with a user-friendly message on failure
export async function requestJSON<TSchema extends v.GenericSchema>(
  url: string,
  init: RequestInit,
  schema: TSchema,
  getErrorMessage: (data: unknown) => string | undefined,
): Promise<v.InferOutput<TSchema>> {
  const host = new URL(url).host
  const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MS)

  let res: Response
  let data: unknown
  try {
    res = await fetch(url, { ...init, signal })
    // the body may not be JSON (e.g. an HTML error page)
    data = await res.json().catch(() => undefined)
  } catch (err) {
    throw signal.aborted ? new Error(`Request to ${host} timed out`) : err
  }
  // the timeout may also hit while reading the body
  if (signal.aborted) {
    throw new Error(`Request to ${host} timed out`)
  }

  if (!res.ok) {
    throw new Error(getErrorMessage(data) || `${res.status} ${res.statusText}`.trim())
  }

  const parsed = v.safeParse(schema, data)
  if (!parsed.success) {
    throw new Error(`Unexpected response from ${host}`)
  }
  return parsed.output
}
