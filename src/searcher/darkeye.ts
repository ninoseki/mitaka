import { ok } from 'neverthrow'

import type { SearchableType } from '~/schemas'
import { buildURL } from '~/utils'

import { Base } from './base'

// DarkEye (https://darkeye.io) runs both services below.

export class HaveIBeenRansomed extends Base {
  public override baseURL: string
  public override name: string
  public override supportedTypes: SearchableType[] = ['email', 'domain']

  public constructor() {
    super()
    this.baseURL = 'https://haveibeenransom.com'
    this.name = 'Have I Been Ransomed?'
  }

  public override searchByEmail(query: string) {
    return ok(buildURL(this.baseURL, '/', { q: query }))
  }

  public override searchByDomain(query: string) {
    return ok(buildURL(this.baseURL, '/', { q: query }))
  }
}

export class BreachHouse extends Base {
  public override baseURL: string
  public override name: string
  public override supportedTypes: SearchableType[] = ['domain']

  public constructor() {
    super()
    this.baseURL = 'https://breach.house'
    this.name = 'Breach House'
  }

  public override searchByDomain(query: string) {
    return ok(buildURL(this.baseURL, '/search_results', { q: query }))
  }
}
