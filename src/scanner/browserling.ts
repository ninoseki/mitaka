import { okAsync } from 'neverthrow'

import type { OptionsType } from '~/schemas'
import type { ScannableType } from '~/types'
import { buildURL } from '~/utils'

import { Base } from './base'

export class Browserling extends Base {
  public override baseURL: string
  public override name: string
  public override supportedTypes: ScannableType[] = ['url']
  public override apiKeyRequired: boolean = false

  public constructor() {
    super()
    this.baseURL = 'https://www.browserling.com'
    this.name = 'Browserling'
  }

  override scanByURL(url: string, _options: OptionsType) {
    return okAsync(buildURL(this.baseURL, `/browse/win/7/ie/11/${encodeURIComponent(url)}`))
  }
}
