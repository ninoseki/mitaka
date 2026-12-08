import { BreachHouse, HaveIBeenRansomed } from '~/searcher'

describe('HaveIBeenRansomed', function () {
  const subject = new HaveIBeenRansomed()

  it('should support email and domain', function () {
    expect(subject.supportedTypes).toEqual(['email', 'domain'])
  })

  describe('#searchByEmail', function () {
    const email = 'test@test.com'
    it('should return a URL', function () {
      expect(subject.searchByEmail(email)._unsafeUnwrap()).toBe(
        'https://haveibeenransom.com/?q=test%40test.com',
      )
    })
  })

  describe('#searchByDomain', function () {
    const domain = 'github.com'
    it('should return a URL', function () {
      expect(subject.searchByDomain(domain)._unsafeUnwrap()).toBe(
        `https://haveibeenransom.com/?q=${domain}`,
      )
    })
  })
})

describe('BreachHouse', function () {
  const subject = new BreachHouse()

  it('should support domain', function () {
    expect(subject.supportedTypes).toEqual(['domain'])
  })

  describe('#searchByDomain', function () {
    const domain = 'github.com'
    it('should return a URL', function () {
      expect(subject.searchByDomain(domain)._unsafeUnwrap()).toBe(
        `https://breach.house/search_results?q=${domain}`,
      )
    })
  })

  describe('#searchByEmail', function () {
    it('should not be implemented', function () {
      expect(subject.searchByEmail('test@test.com')._unsafeUnwrapErr()).toBe('Not Implemented')
    })
  })
})
