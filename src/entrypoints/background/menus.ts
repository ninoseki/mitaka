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
): Promise<void> {
  return new Promise((resolve) => {
    chrome.contextMenus.create(properties, () => {
      const lastError = chrome.runtime.lastError
      if (lastError) {
        // eslint-disable-next-line no-console
        console.warn(`Mitaka: failed to create context menu:${properties.id}`, lastError.message)
      } else if (debug) {
        // eslint-disable-next-line no-console
        console.debug(`Mitaka: context menu:${properties.id} created`)
      }
      resolve()
    })
  })
}

// the tab the current menus were built for (lost when the background restarts)
let menuTabId: number | undefined

// tabId: the tab the selection came from
export function rebuildContextMenus(text: string, tabId?: number): Promise<void> {
  return enqueueMenuTask(async () => {
    const options = await getOptions()
    await chrome.contextMenus.removeAll()
    menuTabId = tabId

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
    await Promise.all(creations)
  })
}

// tabId: remove only if the menus were built for this tab
export function removeContextMenus(tabId?: number): Promise<void> {
  return enqueueMenuTask(async () => {
    if (tabId !== undefined && menuTabId !== undefined && tabId !== menuTabId) {
      return
    }
    await chrome.contextMenus.removeAll()
    menuTabId = undefined
  })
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
