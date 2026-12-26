import { showNotification } from './notification'

export async function openTab(url: string): Promise<void> {
  await chrome.tabs.create({ url })
}

export async function notify(err: string): Promise<void> {
  await showNotification(err)
}
