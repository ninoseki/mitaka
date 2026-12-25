import type { CommandRunner } from '~/command/runner'

import { notify, openTab } from './result'

export async function scan(runner: CommandRunner): Promise<void> {
  const result = await runner.scan()
  await result.match(openTab, notify)
}
