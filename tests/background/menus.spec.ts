import * as v from 'valibot'

import {
  lookupMenuCommand,
  rebuildContextMenus,
  refreshContextMenus,
  removeContextMenus,
  resetMenuState,
} from '~/entrypoints/background/menus'
import { OptionsSchema, type OptionsType } from '~/schemas'
import { getOptions } from '~/storage'

vi.mock('~/storage', () => ({ getOptions: vi.fn<() => Promise<OptionsType>>() }))

const defaultOptions = v.parse(OptionsSchema, {})

// an in-memory stand-in for chrome.contextMenus
function stubContextMenus(session?: Record<string, unknown>) {
  const menus = new Map<string, string>()
  const calls = { removeAll: 0 }
  // set to make the next create fail
  const failure = { next: false }
  const runtime: { lastError?: { message: string } } = {}
  vi.stubGlobal('chrome', {
    runtime,
    storage: session && {
      session: {
        get: async (key: string) => ({ [key]: session[key] }),
        set: async (items: Record<string, unknown>) => Object.assign(session, items),
      },
    },
    contextMenus: {
      removeAll: async () => {
        calls.removeAll++
        menus.clear()
      },
      create: (props: { id: string; title: string }, callback: () => void) => {
        if (failure.next) {
          failure.next = false
          runtime.lastError = { message: 'failed' }
        } else {
          menus.set(props.id, props.title)
        }
        callback()
        runtime.lastError = undefined
      },
    },
  })
  return Object.assign(menus, { calls, failure })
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
    resetMenuState()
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

  it('should not rebuild menus that are up to date', async function () {
    const menus = stubContextMenus()
    await rebuildContextMenus('1.1.1.1', 1)
    await rebuildContextMenus('1.1.1.1', 1)
    expect(menus.calls.removeAll).toBe(1)
    expect(menus.size).toBeGreaterThan(0)

    // the same text from another tab needs menus with that tab's id
    await rebuildContextMenus('1.1.1.1', 2)
    expect(menus.calls.removeAll).toBe(2)
  })

  it('should skip rebuilds superseded by a newer one', async function () {
    const menus = stubContextMenus()
    const release = delayGetOptions()

    const first = rebuildContextMenus('1.1.1.1', 1)
    const second = rebuildContextMenus('8.8.8.8', 1)
    const third = rebuildContextMenus('example.com', 1)
    release()
    await Promise.all([first, second, third])

    expect(menus.calls.removeAll).toBe(1)
    for (const title of menus.values()) {
      expect(title).toContain('example.com')
    }
  })

  it('should keep the menu tab across background restarts', async function () {
    const session = {}
    const menus = stubContextMenus(session)
    await rebuildContextMenus('1.1.1.1', 1)

    // the in-memory state is lost, the session storage is not
    resetMenuState()
    await removeContextMenus(2)
    expect(menus.size).toBeGreaterThan(0)
  })

  it('should rebuild the current menus when options change', async function () {
    const menus = stubContextMenus()
    await rebuildContextMenus('1.1.1.1', 1)
    const before = menus.size

    vi.mocked(getOptions).mockResolvedValue(
      v.parse(OptionsSchema, { disabledSearcherNames: ['Shodan'] }),
    )
    await refreshContextMenus()
    expect(menus.size).toBe(before - 1)
    for (const title of menus.values()) {
      expect(title).not.toContain('Shodan')
    }
  })

  it('should not refresh when there are no menus', async function () {
    const menus = stubContextMenus()
    await refreshContextMenus()
    expect(menus.calls.removeAll).toBe(0)
  })

  it('should retry after a failed menu creation', async function () {
    const menus = stubContextMenus()
    menus.failure.next = true
    await rebuildContextMenus('1.1.1.1', 1)

    // the same request is not skipped as up to date
    await rebuildContextMenus('1.1.1.1', 1)
    expect(menus.calls.removeAll).toBe(2)
  })

  it('should look up the command of a menu item', async function () {
    const menus = stubContextMenus()
    await rebuildContextMenus('1.1.1.1', 42)
    for (const [id, title] of menus) {
      // ids are short keys: the query lives in the background only
      expect(id).not.toContain('1.1.1.1')
      const found = await lookupMenuCommand(id)
      expect(found).toMatchObject({ command: { query: '1.1.1.1', type: 'ip' }, tabId: 42 })
      expect(title).toContain(found!.command.name)
    }
  })

  it('should not find items of replaced menus', async function () {
    const menus = stubContextMenus()
    await rebuildContextMenus('1.1.1.1', 1)
    const [oldId] = menus.keys()

    await rebuildContextMenus('8.8.8.8', 1)
    expect(await lookupMenuCommand(oldId!)).toBeUndefined()
  })

  it('should not find items after removal', async function () {
    const menus = stubContextMenus()
    await rebuildContextMenus('1.1.1.1', 1)
    const [id] = menus.keys()
    await removeContextMenus()
    expect(await lookupMenuCommand(id!)).toBeUndefined()
  })

  it('should find commands across background restarts', async function () {
    const session = {}
    const menus = stubContextMenus(session)
    await rebuildContextMenus('1.1.1.1', 1)
    const [id] = menus.keys()

    resetMenuState()
    expect(await lookupMenuCommand(id!)).toMatchObject({ command: { query: '1.1.1.1' } })
  })

  it('should not find unknown ids', async function () {
    stubContextMenus()
    expect(await lookupMenuCommand('not an id')).toBeUndefined()
    await rebuildContextMenus('1.1.1.1', 1)
    expect(await lookupMenuCommand('{"query":"1.1.1.1"}')).toBeUndefined()
  })
})
