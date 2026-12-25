import * as v from 'valibot'

import { parseCommand, rebuildContextMenus } from '~/entrypoints/background/menus'
import { OptionsSchema, type OptionsType } from '~/schemas'
import { getOptions } from '~/storage'

vi.mock('~/storage', () => ({ getOptions: vi.fn<() => Promise<OptionsType>>() }))

const defaultOptions = v.parse(OptionsSchema, {})

// an in-memory stand-in for chrome.contextMenus
function stubContextMenus() {
  const menus = new Map<string, string>()
  vi.stubGlobal('chrome', {
    runtime: { lastError: undefined },
    contextMenus: {
      removeAll: async () => menus.clear(),
      create: (props: { id: string; title: string }, callback: () => void) => {
        menus.set(props.id, props.title)
        callback()
      },
    },
  })
  return menus
}

// getOptions that resolves only when release() is called
function delayGetOptions() {
  let release = () => {}
  const pending = new Promise<OptionsType>((resolve) => {
    release = () => resolve(defaultOptions)
  })
  vi.mocked(getOptions).mockImplementationOnce(() => pending)
  return release
}

describe('context menus', function () {
  beforeEach(function () {
    vi.mocked(getOptions).mockResolvedValue(defaultOptions)
  })

  afterEach(function () {
    vi.unstubAllGlobals()
    vi.mocked(getOptions).mockReset()
  })

  it('should build menus for the selection', async function () {
    const menus = stubContextMenus()
    await rebuildContextMenus('1.1.1.1')
    expect(menus.size).toBeGreaterThan(0)
    for (const title of menus.values()) {
      expect(title).toContain('1.1.1.1')
    }
  })

  it('should apply requests in arrival order', async function () {
    const menus = stubContextMenus()
    const release = delayGetOptions()

    // the first request is still loading options when the second arrives
    const first = rebuildContextMenus('1.1.1.1')
    const second = rebuildContextMenus('example.com')
    release()
    await Promise.all([first, second])

    for (const title of menus.values()) {
      expect(title).toContain('example.com')
    }
  })
})

describe('parseCommand', function () {
  it('should return undefined for an invalid id', function () {
    expect(parseCommand('not json')).toBeUndefined()
    expect(parseCommand('{"foo":"bar"}')).toBeUndefined()
  })
})
