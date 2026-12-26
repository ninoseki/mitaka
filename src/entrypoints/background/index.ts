import { CommandRunner } from '~/command/runner'
import { onMessage } from '~/messaging'
import { getOptions } from '~/storage'

import {
  lookupMenuCommand,
  rebuildContextMenus,
  refreshContextMenus,
  removeContextMenus,
} from './menus'
import { showNotification } from './notification'
import { scan } from './scan'
import { search, searchAll } from './search'

export default defineBackground(() => {
  // message handler
  onMessage('createContextMenus', async (message) => {
    await rebuildContextMenus(message.data.text, message.sender.tab?.id)
  })

  onMessage('removeContextMenus', async (message) => {
    await removeContextMenus(message.sender.tab?.id)
  })

  // menus survive restarts while the state of what they were built for may not: start clean
  chrome.runtime.onStartup.addListener(() => void removeContextMenus())
  chrome.runtime.onInstalled.addListener(() => void removeContextMenus())

  // options decide which menus there are (the session area holds only the menu state)
  chrome.storage.onChanged.addListener((_changes, areaName) => {
    if (areaName === 'sync' || areaName === 'local') {
      void refreshContextMenus()
    }
  })

  // the page is gone, so are its menus (the new page may not run the content script)
  chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
    if (changeInfo.status === 'loading') {
      void removeContextMenus(tabId)
    }
  })

  // context menus on-clicked handler
  chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    try {
      // the id is a key to the command the background stored when it built the menus
      const found = await lookupMenuCommand(info.menuItemId.toString())

      // menus that have been replaced since they were shown (the current ones are kept)
      if (!found) {
        await showNotification('The selection has changed. Please select the text again.')
        return
      }

      // menus built for another tab's selection (e.g. a page without the content script)
      if (found.tabId !== undefined && found.tabId !== tab?.id) {
        await removeContextMenus()
        await showNotification('The selection has changed. Please select the text again.')
        return
      }

      const options = await getOptions()
      const runner = new CommandRunner(found.command, options)
      switch (runner.command.action) {
        case 'search':
          if (runner.command.name === 'all') {
            await searchAll(runner)
            break
          }
          await search(runner)
          break
        case 'scan':
          await scan(runner)
          break
      }
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Mitaka: failed to run command', err)
    }
  })
})
