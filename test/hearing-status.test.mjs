import assert from 'node:assert/strict'
import test from 'node:test'
import { failureMessage } from '../public/hearing-status.mjs'

test('maps known nested failures to safe messages and ignores raw provider text', () => {
  assert.match(failureMessage({ stage: 'advocate', budget: { calls: [{ issue: 'credits' }] } }), /credits/)
  assert.match(failureMessage({ stage: 'daily_limit', budget: { calls: [{ issue: 'credits' }] } }), /limit/)
  assert.doesNotMatch(failureMessage({ stage: '<secret>', budget: { calls: [{ issue: '<secret>' }] } }), /secret/)
  assert.match(failureMessage({ stage: 'constructor' }), /without a complete panel/)
})
