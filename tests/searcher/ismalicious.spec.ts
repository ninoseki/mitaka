import * as v from 'valibot'

import { CommandRunner } from '~/command/runner'
import { OptionsSchema } from '~/schemas'
import { IsMalicious, Searchers } from '~/searcher'
import { Selector } from '~/selector'

describe('isMalicious', function () {
  const subject = new IsMalicious()
  const options = v.parse(OptionsSchema, {})

  it.each([
    ['8[.]8[.]8[.]8', 'ip', '8.8.8.8'],
    ['docs[.]example.com', 'domain', 'docs.example.com'],
  ] as const)('opens a report for the selected %s', (input, type, query) => {
    const slot = new Selector(input)
      .getSearcherSlots()
      .find((s) => s.analyzer.name === subject.name)
    expect(slot).toMatchObject({ type, query })
    const runner = new CommandRunner(
      { name: subject.name, action: 'search', type, query },
      options,
      input,
    )
    expect(runner.search()._unsafeUnwrap()).toBe(`https://ismalicious.com/report?query=${query}`)
  })

  it.each([
    '0.0.0.0',
    '10.0.0.1',
    '100.64.0.1',
    '127.0.0.1',
    '169.254.1.1',
    '172.31.0.1',
    '192.0.0.1',
    '192.0.2.1',
    '192.88.99.1',
    '192.168.1.1',
    '198.18.0.1',
    '198.51.100.1',
    '203.0.113.1',
    '224.0.0.1',
    '255.255.255.255',
    '8.8.8.8:443',
  ])('rejects %s as a public IPv4 address', (query) => {
    expect(subject.searchByIP(query)._unsafeUnwrapErr()).toBe(
      'Select a public IPv4 address or domain',
    )
    expect(
      new Selector(query).getSearcherSlots().some((s) => s.analyzer.name === subject.name),
    ).toBe(false)
  })

  it.each([
    'host.internal',
    'printer.home.arpa',
    `${'a'.repeat(64)}.com`,
    `${'abc.'.repeat(63)}com`,
    'example.com.local',
    'user@example.com',
    'https://example.com/?token=demo',
    'ticket about example.com',
    'example.com?token=demo',
  ])('rejects %s as a standalone domain', (query) => {
    expect(subject.searchByDomain(query)._unsafeUnwrapErr()).toBe(
      'Select a public IPv4 address or domain',
    )
    expect(
      new Selector(query).getSearcherSlots().some((s) => s.analyzer.name === subject.name),
    ).toBe(false)
  })

  it.each([undefined, 'See details', 'other.com', 'ticket about example.com'])(
    'rejects a stale menu or link target when the selected text is %s',
    (selection) => {
      const runner = new CommandRunner(
        { name: subject.name, action: 'search', type: 'domain', query: 'example.com' },
        options,
        selection,
      )
      expect(runner.search()._unsafeUnwrapErr()).toBe('Select the indicator again')
    },
  )

  it('respects disabled searchers', () => {
    const selector = new Selector('example.com', {
      ...options,
      disabledSearcherNames: [subject.name],
    })
    expect(selector.getSearcherSlots().some((s) => s.analyzer.name === subject.name)).toBe(false)
  })

  it('keeps direct-only searchers out of search all and its menu count', () => {
    const query = 'example.com'
    const runner = new CommandRunner(
      { name: 'all', action: 'search', type: 'domain', query },
      options,
    )
    const urls = runner.searchAll().map((result) => result._unsafeUnwrap())
    expect(urls).toContain('https://radar.cloudflare.com/domain/example.com')
    expect(urls).not.toContain('https://ismalicious.com/report?query=example.com')

    const disabledSearcherNames = Searchers.map((s) => s.name).filter(
      (name) => name !== subject.name && name !== 'Radar',
    )
    const slots = new Selector(query, { ...options, disabledSearcherNames }).getSearcherSlots()
    expect(slots.map((s) => s.analyzer.name)).toEqual([subject.name, 'Radar'])
  })
})
