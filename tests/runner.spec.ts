import * as v from 'valibot'

import { CommandRunner } from '~/command/runner'
import { OptionsSchema } from '~/schemas'

describe('CommandRunner', function () {
  describe('#scan', function () {
    it('should respect disabled scanners in options', async function () {
      const options = v.parse(OptionsSchema, {
        disabledScannerNames: ['urlscan.io'],
        urlscanAPIKey: 'dummy',
      })
      const runner = new CommandRunner(
        { action: 'scan', name: 'urlscan.io', query: 'https://example.com', type: 'url' },
        options,
      )
      const result = await runner.scan()
      expect(result.isErr()).toBe(true)
      expect(result._unsafeUnwrapErr()).toBe('Slot for urlscan.io is missing')
    })
  })
})
