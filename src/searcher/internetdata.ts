import { ok } from 'neverthrow'

import type { SearchableType } from '~/schemas'
import { buildURL } from '~/utils'

import { Base } from './base'

export class InternetData extends Base {
  public override baseURL: string
  public override name: string
  public override supportedTypes: SearchableType[] = ['ip', 'asn']

  public constructor() {
    super()
    this.baseURL = 'https://internetdata.io'
    this.name = 'InternetData'
  }

  public override searchByIP(query: string) {
    return ok(buildURL(this.baseURL, `/${query}`))
  }

  public override searchByASN(query: string) {
    return ok(buildURL(this.baseURL, `/${query}`))
  }
}
