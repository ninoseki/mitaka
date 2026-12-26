import { debounce } from '@github/mini-throttle'

import { sendMessage } from '~/messaging'
import { getSyncOptions } from '~/storage'

// whether this page has created context menus that should be cleared
let hasMenus = false

export async function onSelectionChange(): Promise<void> {
  // only non-sensitive options are needed here (API keys stay in the background)
  const options = await getSyncOptions()

  const selection = window.getSelection()
  const selectionText = selection ? selection.toString().trim() : null
  let link: string | null = null

  if (selection && selection.rangeCount > 0) {
    const range = selection.getRangeAt(0).startContainer.parentElement
    if (range && range.hasAttribute('href')) {
      link = range.getAttribute('href')
    }
  }

  const text = ((): string => {
    if (options.href && link) {
      return link
    }
    return selectionText || ''
  })()

  if (text === '') {
    // clear menus left from the previous selection
    if (hasMenus) {
      hasMenus = false
      await sendMessage('removeContextMenus')
    }
    return
  }

  if (options.debug) {
    // eslint-disable-next-line no-console
    console.debug(`Mitaka: "${text}" selected`)
  }
  hasMenus = true
  await sendMessage('createContextMenus', { text })
}

async function safeOnSelectionChange(): Promise<void> {
  try {
    await onSelectionChange()
  } catch {
    // e.g. the extension was reloaded and this content script is orphaned
  }
}

export default defineContentScript({
  matches: ['https://*/*', 'http://*/*'],
  main(ctx) {
    // follow the selection while it changes
    ctx.addEventListener(
      document,
      'selectionchange',
      debounce(async () => {
        await safeOnSelectionChange()
      }, 250),
    )

    // the context menu is read when it opens, so do not wait for the debounce once a selection
    // is done (the background skips rebuilding menus that are already up to date)
    for (const type of ['mouseup', 'keyup', 'contextmenu'] as const) {
      ctx.addEventListener(document, type, () => void safeOnSelectionChange(), {
        capture: true,
      })
    }

    // another tab may have replaced the menus while this one was in the background
    ctx.addEventListener(document, 'visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        void safeOnSelectionChange()
      }
    })
    ctx.addEventListener(window, 'focus', () => void safeOnSelectionChange())
  },
})
