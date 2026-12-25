import { CommandRunner } from '~/command/runner'
import { onMessage } from '~/messaging'
import { getOptions } from '~/storage'

import { parseCommand, rebuildContextMenus } from './menus'
import { scan } from './scan'
import { search, searchAll } from './search'

export default defineBackground(() => {
  // message handler
  onMessage('createContextMenus', async (message) => {
    // remove old context menus before creating new ones
    await rebuildContextMenus(message.data.text)
  })

  // context menus on-clicked handler
  chrome.contextMenus.onClicked.addListener(async (info) => {
    try {
      // id is JSON string represents command
      const id: string = info.menuItemId.toString()
      const command = parseCommand(id)
      if (!command) {
        // eslint-disable-next-line no-console
        console.warn(`Mitaka: invalid context menu id: ${id}`)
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
