import { errAsync, ResultAsync } from 'neverthrow'
import * as v from 'valibot'

import type { OptionsType } from '~/schemas'
import type { ScannableType } from '~/types'
import { buildURL } from '~/utils'

import { Base } from './base'
import { requestJSON } from './request'

const Data = v.object({
  id: v.string(),
  type: v.string(),
})

const Response = v.object({
  data: Data,
})

const ErrorMessage = v.object({
  message: v.string(),
})

const ErrorResponse = v.object({
  error: ErrorMessage,
})

export class VirusTotal extends Base {
  public override baseURL: string
  public override name: string
  public override supportedTypes: ScannableType[] = ['url']

  public constructor() {
    super()
    this.baseURL = 'https://www.virustotal.com'
    this.name = 'VirusTotal'
  }

  private permaLink(id: string): string {
    // id format: u-{SHA256}-{?}
    // e.g. u-ef8678c0f43f6142407ca89b4a376556cd4472d26b5952efa6d3821fa9fc597b-1589690619
    const parts = id.split('-')
    const sha256 = parts[1]
    return buildURL(this.baseURL, `/gui/url/${sha256}/details`)
  }

  override scanByURL(url: string, options: OptionsType) {
    const apiKey = options.virusTotalAPIKey
    if (!apiKey) {
      return errAsync('Please set your VirusTotal API key via the option.')
    }

    const formData = new FormData()
    formData.append('url', url)

    const headers = {
      'x-apikey': apiKey,
    }

    const scan = async () => {
      const parsed = await requestJSON(
        buildURL(this.baseURL, '/api/v3/urls'),
        { method: 'POST', headers, body: formData },
        Response,
        (data) => {
          const parsed = v.safeParse(ErrorResponse, data)
          return parsed.success ? parsed.output.error.message : undefined
        },
      )
      return this.permaLink(parsed.data.id)
    }

    return ResultAsync.fromThrowable(scan, (err: unknown) =>
      err instanceof Error ? err.message : String(err),
    )()
  }
}
