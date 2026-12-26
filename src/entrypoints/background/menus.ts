import { commandToMessage } from '~/command/packer'
import type { CommandActionType, CommandType } from '~/schemas'
import { Selector } from '~/selector'
import { getOptions } from '~/storage'
import { isSearcher } from '~/utils'

// run context menu operations one at a time
let menuQueue: Promise<void> = Promise.resolve()

function enqueueMenuTask(task: () => Promise<void>): Promise<void> {
  const next = menuQueue.then(task).catch((err: unknown) => {
    // eslint-disable-next-line no-console
    console.error('Mitaka: context menu task failed', err)
  })
  menuQueue = next
  return next
}

function createContextMenu(
  properties: chrome.contextMenus.CreateProperties,
  debug: boolean,
): Promise<boolean> {
  return new Promise((resolve) => {
    chrome.contextMenus.create(properties, () => {
      const lastError = chrome.runtime.lastError
      if (lastError) {
        // eslint-disable-next-line no-console
        console.warn(`Mitaka: failed to create context menu:${properties.id}`, lastError.message)
        resolve(false)
        return
      }
      if (debug) {
        // eslint-disable-next-line no-console
        console.debug(`Mitaka: context menu:${properties.id} created`)
      }
      resolve(true)
    })
  })
}

interface MenuState {
  text: string
  tabId?: number
  // menu item id -> the command it runs (ids are `${token}:${index}`, unique per build)
  commands: Record<string, CommandType>
}

const MENU_STATE_KEY = 'mitaka:menus'

// cached copy of the persisted state (undefined: not loaded yet)
let menuState: MenuState | null | undefined

// storage.session survives service worker restarts (not available everywhere)
function sessionStorage(): chrome.storage.StorageArea | undefined {
  return globalThis.chrome?.storage?.session
}

async function loadMenuState(): Promise<MenuState | null> {
  if (menuState === undefined) {
    try {
      const stored = await sessionStorage()?.get(MENU_STATE_KEY)
      menuState = (stored?.[MENU_STATE_KEY] as MenuState | undefined) ?? null
    } catch {
      menuState = null
    }
  }
  return menuState
}

async function saveMenuState(state: MenuState | null): Promise<void> {
  menuState = state
  try {
    await sessionStorage()?.set({ [MENU_STATE_KEY]: state })
  } catch {
    // keep the in-memory copy only
  }
}

// replace the menus with ones for the text (call it inside a menu task)
async function buildContextMenus(text: string, tabId?: number): Promise<void> {
  const options = await getOptions()

  await chrome.contextMenus.removeAll()
  // forget the old menus first: the state must never claim menus that are not there
  await saveMenuState(null)

  const selector = new Selector(text, options)
  const contexts: [
    `${chrome.contextMenus.ContextType}`,
    ...`${chrome.contextMenus.ContextType}`[],
  ] = ['selection']

  // a fresh token per build: an id from earlier menus never matches the current commands
  const token = crypto.randomUUID().slice(0, 8)
  const commands: Record<string, CommandType> = {}

  const creations = selector.getSlots().map((slot, index) => {
    const action: CommandActionType = isSearcher(slot.analyzer) ? 'search' : 'scan'
    const command: CommandType = {
      action,
      name: slot.analyzer.name,
      query: slot.query,
      type: slot.type,
    }
    const id = `${token}:${index}`
    commands[id] = command
    const title = commandToMessage(command)
    return createContextMenu({ contexts, id, title }, options.debug)
  })
  const created = await Promise.all(creations)

  // a failed creation leaves the state empty, so the next request retries
  if (created.every(Boolean)) {
    await saveMenuState({ text, tabId, commands })
  }
}

// bumped on every rebuild request: a queued rebuild superseded by a newer one is skipped
// (removals run in order and do not cancel rebuilds: they may come from another tab)
let generation = 0

// tabId: the tab the selection came from
export function rebuildContextMenus(text: string, tabId?: number): Promise<void> {
  const myGeneration = ++generation
  return enqueueMenuTask(async () => {
    if (myGeneration !== generation) {
      return
    }

    // rebuilding the same menus would open a window with no menus at all
    const current = await loadMenuState()
    if (current && current.text === text && current.tabId === tabId) {
      return
    }

    await buildContextMenus(text, tabId)
  })
}

// rebuild the current menus, e.g. with changed options
export function refreshContextMenus(): Promise<void> {
  return enqueueMenuTask(async () => {
    const current = await loadMenuState()
    if (current) {
      await buildContextMenus(current.text, current.tabId)
    }
  })
}

// tabId: remove only if the menus were built for this tab
export function removeContextMenus(tabId?: number): Promise<void> {
  return enqueueMenuTask(async () => {
    const current = await loadMenuState()
    if (tabId !== undefined && current?.tabId !== undefined && tabId !== current.tabId) {
      return
    }
    await chrome.contextMenus.removeAll()
    await saveMenuState(null)
  })
}

// for tests
export function resetMenuState(): void {
  menuState = undefined
  generation = 0
}

export interface MenuCommand {
  command: CommandType
  // the tab the menus were built for
  tabId?: number
}

// the command of a clicked menu item (undefined: the item is not one of the current menus)
export async function lookupMenuCommand(id: string): Promise<MenuCommand | undefined> {
  const current = await loadMenuState()
  const command = current?.commands[id]
  return command ? { command, tabId: current.tabId } : undefined
}
