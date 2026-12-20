import { isDomain, isIPv4 } from 'ioc-extractor'
import { err, ok } from 'neverthrow'

import type { SearchableType } from '~/schemas'
import { buildURL } from '~/utils'

import { Base } from './base'

function isPublicIPv4(query: string): boolean {
  if (!isIPv4(query)) return false

  // Exclude non-public ranges from the IANA IPv4 Special-Purpose Address Registry
  // as well as multicast. Keep the two globally reachable 192.0.0.0/24 exceptions.
  const [a = 0, b = 0, c, d] = query.split('.').map(Number)
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && c === 0 && d !== 9 && d !== 10) ||
    (a === 192 && b === 0 && c === 2) ||
    (a === 192 && b === 88 && c === 99) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113)
  )
}

export class IsMalicious extends Base {
  public override baseURL = 'https://ismalicious.com'
  public override name = 'isMalicious'
  public override supportedTypes: SearchableType[] = ['ip', 'domain']
  public explicitOnly = true

  public canSearch(type: SearchableType, query: string): boolean {
    if (type === 'ip') return isPublicIPv4(query)
    return (
      type === 'domain' &&
      query.length <= 253 &&
      isDomain(query) &&
      query.split('.').every((label) => label.length <= 63) &&
      !query.toLowerCase().endsWith('.arpa')
    )
  }

  public override searchByIP(query: string) {
    return this.report('ip', query)
  }

  public override searchByDomain(query: string) {
    return this.report('domain', query)
  }

  private report(type: SearchableType, query: string) {
    if (!this.canSearch(type, query)) return err('Select a public IPv4 address or domain')
    return ok(buildURL(this.baseURL, '/report', { query }))
  }
}
