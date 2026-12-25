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

export function rebuildContextMenus(text: string): Promise<void> {
  return enqueueMenuTask(async () => {
    const options = await getOptions()
    await chrome.contextMenus.removeAll()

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
      // it tells action, query, type and target to the listener
      const id = commandToID(command)
      const title = commandToMessage(command)
      return createContextMenu({ contexts, id, title }, options.debug)
    })
    await Promise.all(creations)
  })
}

export function removeContextMenus(): Promise<void> {
  return enqueueMenuTask(async () => {
    await chrome.contextMenus.removeAll()
  })
}

export function parseCommand(id: string): CommandType | undefined {
  try {
    const result = v.safeParse(CommandSchema, JSON.parse(id))
    return result.success ? result.output : undefined
  } catch {
    return undefined
  }
}
