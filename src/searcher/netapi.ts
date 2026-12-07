import { ok } from 'neverthrow'

import type { SearchableType } from '~/schemas'
import { buildURL } from '~/utils'

import { Base } from './base'

export class NetAPI extends Base {
  public override baseURL: string
  public override name: string
  public override supportedTypes: SearchableType[] = ['ip', 'domain']

  public constructor() {
    super()
    this.baseURL = 'https://netapi.com'
    this.name = 'NetAPI'
  }

  public override searchByIP(query: string) {
    return ok(buildURL(this.baseURL, `/lookup-ip/${query}/`))
  }

  public override searchByDomain(query: string) {
    return ok(buildURL(this.baseURL, `/lookup-domain/${query}/`))
  }
}
