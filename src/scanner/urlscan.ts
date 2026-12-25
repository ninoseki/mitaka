import { errAsync, ResultAsync } from 'neverthrow'
import * as v from 'valibot'

import type { OptionsType } from '~/schemas'
import type { ScannableType } from '~/types'

import { Base } from './base'
import { requestJSON } from './request'

const Response = v.object({
  result: v.string(),
})

const ErrorResponse = v.object({
  message: v.string(),
  status: v.number(),
})

export class URLScan extends Base {
  public override baseURL: string
  public override name: string
  public override supportedTypes: ScannableType[] = ['ip', 'domain', 'url']

  public constructor() {
    super()
    this.baseURL = 'https://urlscan.io'
    this.name = 'urlscan.io'
  }

  override scanByIP(ip: string, options: OptionsType) {
    return this.scan(ip, options)
  }

  override scanByDomain(domain: string, options: OptionsType) {
    return this.scan(domain, options)
  }

  override scanByURL(url: string, options: OptionsType) {
    return this.scan(url, options)
  }

  private scan(query: string, options: OptionsType) {
    const apiKey = options.urlscanAPIKey
    if (!apiKey) {
      return errAsync('Please set your urlscan.io API key via the option.')
    }

    const scan = async () => {
      const parsed = await requestJSON(
        `${this.baseURL}/api/v1/scan/`,
        {
          method: 'POST',
          headers: {
            'API-KEY': apiKey,
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            visibility: options.urlscanVisibility,
            url: query,
          }),
        },
        Response,
        (data) => {
          const parsed = v.safeParse(ErrorResponse, data)
          return parsed.success ? parsed.output.message : undefined
        },
      )
      return `${parsed.result}loading`
    }

    return ResultAsync.fromThrowable(scan, (err: unknown) =>
      err instanceof Error ? err.message : String(err),
    )()
  }
}
