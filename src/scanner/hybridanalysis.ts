import { errAsync, ResultAsync } from 'neverthrow'
import * as v from 'valibot'

import type { OptionsType } from '~/schemas'
import type { ScannableType } from '~/types'

import { Base } from './base'
import { requestJSON } from './request'

const Response = v.object({
  sha256: v.string(),
})

const ErrorResponse = v.object({
  message: v.string(),
})

export class HybridAnalysis extends Base {
  public override baseURL: string
  public override name: string
  public override supportedTypes: ScannableType[] = ['url']

  public constructor() {
    super()
    this.baseURL = 'https://www.hybrid-analysis.com'
    this.name = 'HybridAnalysis'
  }

  override scanByURL(url: string, options: OptionsType) {
    const apiKey = options.hybridAnalysisAPIKey
    if (!apiKey) {
      return errAsync('Please set your HybridAnalysis API key via the option.')
    }

    const formData = new FormData()
    formData.append('scan_type', 'all')
    formData.append('url', url)

    const headers = {
      'api-key': apiKey,
      'user-agent': 'Falcon Sandbox',
    }

    const scan = async () => {
      const parsed = await requestJSON(
        `${this.baseURL}/api/v2/quick-scan/url`,
        { method: 'POST', headers, body: formData },
        Response,
        (data) => {
          const parsed = v.safeParse(ErrorResponse, data)
          return parsed.success ? parsed.output.message : undefined
        },
      )
      const sha256: string = parsed.sha256
      return `https://www.hybrid-analysis.com/sample/${sha256}/`
    }

    return ResultAsync.fromThrowable(scan, (err: unknown) =>
      err instanceof Error ? err.message : String(err),
    )()
  }
}
