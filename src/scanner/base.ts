import { errAsync, ResultAsync } from 'neverthrow'

import type { OptionsType } from '~/schemas'
import type { ScannableType, Scanner } from '~/types'

export class Base implements Scanner {
  public baseURL: string
  public name: string
  public supportedTypes: ScannableType[] = []
  public apiKeyRequired: boolean = true

  public constructor() {
    this.baseURL = 'http://example.com'
    this.name = 'Base'
  }

  public scanByURL(_url: string, _options: OptionsType): ResultAsync<string, string> {
    return errAsync('Not implemented')
  }

  public scanByIP(_ip: string, _options: OptionsType): ResultAsync<string, string> {
    return errAsync('Not implemented')
  }

  public scanByDomain(_domain: string, _options: OptionsType): ResultAsync<string, string> {
    return errAsync('Not implemented')
  }
}
