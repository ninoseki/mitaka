import { InternetData } from '~/searcher'

describe('InternetData', function () {
  const subject = new InternetData()

  it('should support ip and asn', function () {
    expect(subject.supportedTypes).toEqual(['ip', 'asn'])
  })

  describe('#searchByIP', function () {
    const ip = '1.1.1.1'
    it('should return a URL', function () {
      expect(subject.searchByIP(ip)._unsafeUnwrap()).toBe(
        `https://internetdata.io/${ip}`,
      )
    })
  })

  describe('#searchByASN', function () {
    const asn = 'AS13335'
    it('should return a URL', function () {
      expect(subject.searchByASN(asn)._unsafeUnwrap()).toBe(
        `https://internetdata.io/${asn}`,
      )
    })
  })
})
