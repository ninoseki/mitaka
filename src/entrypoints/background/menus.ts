import * as v from 'valibot'

import { commandToID, commandToMessage } from '~/command/packer'
import { type CommandActionType, CommandSchema, type CommandType } from '~/schemas'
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
}

const MENU_STATE_KEY = 'mitaka:menuState'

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

  const creations = selector.getSlots().map((slot) => {
    const action: CommandActionType = isSearcher(slot.analyzer) ? 'search' : 'scan'
    const command: CommandType = {
      action,
      name: slot.analyzer.name,
      query: slot.query,
      type: slot.type,
    }
    // it tells action, query, type, target and source tab to the listener
    const id = commandToID(command, tabId)
    const title = commandToMessage(command)
    return createContextMenu({ contexts, id, title }, options.debug)
  })
  const created = await Promise.all(creations)

  // a failed creation leaves the state empty, so the next request retries
  if (created.every(Boolean)) {
    await saveMenuState({ text, tabId })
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

const MenuIDSchema = v.object({
  ...CommandSchema.entries,
  tabId: v.optional(v.number()),
})

export function parseMenuID(id: string): v.InferOutput<typeof MenuIDSchema> | undefined {
  try {
    const result = v.safeParse(MenuIDSchema, JSON.parse(id))
    return result.success ? result.output : undefined
  } catch {
    return undefined
  }
}
