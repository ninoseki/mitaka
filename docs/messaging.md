# Messaging between the content script and the background

## Overview

```mermaid
sequenceDiagram
    actor User
    participant CS as Content script
    participant BG as Background

    User->>CS: select text
    CS->>BG: createContextMenus { text }
    Note over BG: build menus for the text

    User->>CS: clear the selection
    CS->>BG: removeContextMenus
    Note over BG: remove the menus

    User->>BG: click a menu item
    Note over BG: look up the command, then search / scan
```

## Creating menus

The content script sends `createContextMenus { text }` when the page has a selection. The text is the selected text, or the selected link's `href` when the `href` option is on.

It sends the message on these events:

- `selectionchange` (debounced): follows the selection as it changes.
- `mouseup`, `keyup` and `contextmenu`: sent right away, because the browser reads the menus when the context menu opens.
- `visibilitychange` and window `focus`: another tab may have replaced the menus while this one was in the background.

The background then rebuilds the menus (`rebuildContextMenus` in [`src/entrypoints/background/menus.ts`](../src/entrypoints/background/menus.ts)):

1. Menu operations run one at a time, in a queue.
2. A rebuild that a newer one has replaced while waiting in the queue is skipped.
3. If the menus are already built for the same text and tab, nothing happens. Rebuilding identical menus while the context menu is opening would show an empty menu.
4. Otherwise it removes the old menus and creates one item for each searcher or scanner that applies to the text, such as `Search 1.1.1.1 as IP on Shodan`.

When the options change, the background rebuilds the current menus, because the options decide which items exist.

## Removing menus

Menus are removed when:

- The selection is cleared: the content script sends `removeContextMenus`. The background removes the menus only if they were built for that tab, so it doesn't remove menus another tab has built since.
- A page in the tab that the menus were built for starts loading: the new page may not run the content script.
- The browser starts, or the extension is installed or updated.

## Menu clicks

Each menu item id is a short key (`${token}:${index}`). The background keeps the command for each id in `chrome.storage.session`, so clicking an item looks the command up there.

A new token is made for every set of menus, so an item from older menus is not found. The background then shows a "selection has changed" notification.
