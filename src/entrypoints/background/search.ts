import type { CommandRunner } from '~/command/runner'

import { notify, openTab } from './result'

export async function searchAll(runner: CommandRunner): Promise<void> {
  const results = runner.searchAll()
  await Promise.all(results.map((result) => result.match(openTab, notify)))
}

export async function search(runner: CommandRunner): Promise<void> {
  const result = runner.search()
  await result.match(openTab, notify)
}
