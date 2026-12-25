import { CommandRunner } from '~/command/runner'
import { onMessage } from '~/messaging'
import { getOptions } from '~/storage'

import { parseMenuID, rebuildContextMenus, removeContextMenus } from './menus'
import { showNotification } from './notification'
import { scan } from './scan'
import { search, searchAll } from './search'

export default defineBackground(() => {
  // message handler
  onMessage('createContextMenus', async (message) => {
    // remove old context menus before creating new ones
    await rebuildContextMenus(message.data.text, message.sender.tab?.id)
  })

  onMessage('removeContextMenus', async (message) => {
    await removeContextMenus(message.sender.tab?.id)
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
      // id is JSON string represents command
      const id: string = info.menuItemId.toString()
      const parsed = parseMenuID(id)
      if (!parsed) {
        // eslint-disable-next-line no-console
        console.warn(`Mitaka: invalid context menu id: ${id}`)
        return
      }

      // menus built for another tab's selection (e.g. a page without the content script)
      const { tabId, ...command } = parsed
      if (tabId !== undefined && tabId !== tab?.id) {
        await removeContextMenus()
        await showNotification('The selection has changed. Please select the text again.')
        return
      }

      const options = await getOptions()
      const runner = new CommandRunner(command, options)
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
