import * as v from 'valibot'

import {
  parseMenuID,
  rebuildContextMenus,
  removeContextMenus,
} from '~/entrypoints/background/menus'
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
    await rebuildContextMenus('1.1.1.1', 1)
    expect(menus.size).toBeGreaterThan(0)
    for (const title of menus.values()) {
      expect(title).toContain('1.1.1.1')
    }
  })

  it('should apply requests in arrival order', async function () {
    const menus = stubContextMenus()
    const release = delayGetOptions()

    // the first request is still loading options when the second arrives
    const first = rebuildContextMenus('1.1.1.1', 1)
    const second = rebuildContextMenus('example.com', 1)
    release()
    await Promise.all([first, second])

    for (const title of menus.values()) {
      expect(title).toContain('example.com')
    }
  })

  it('should not rebuild menus after a later removal', async function () {
    const menus = stubContextMenus()
    const release = delayGetOptions()

    const rebuild = rebuildContextMenus('1.1.1.1', 1)
    const remove = removeContextMenus()
    release()
    await Promise.all([rebuild, remove])

    expect(menus.size).toBe(0)
  })

  it('should keep menus when another tab asks for removal', async function () {
    const menus = stubContextMenus()
    await rebuildContextMenus('1.1.1.1', 1)
    await removeContextMenus(2)
    expect(menus.size).toBeGreaterThan(0)

    await removeContextMenus(1)
    expect(menus.size).toBe(0)
  })

  it('should include the source tab in menu ids', async function () {
    const menus = stubContextMenus()
    await rebuildContextMenus('1.1.1.1', 42)
    const [id] = menus.keys()
    expect(parseMenuID(id!)).toMatchObject({ query: '1.1.1.1', type: 'ip', tabId: 42 })
  })
})

describe('parseMenuID', function () {
  it('should return undefined for an invalid id', function () {
    expect(parseMenuID('not json')).toBeUndefined()
    expect(parseMenuID('{"foo":"bar"}')).toBeUndefined()
  })
})
