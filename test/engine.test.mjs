import assert from 'node:assert/strict'
import test from 'node:test'
import { runPanel } from '../src/engine.mjs'
import { CASE } from '../public/case.mjs'
import { PROFILES } from '../src/profiles.mjs'

const claim = { text: 'A claim tied to the record.', factIds: ['F01'] }
const common = { objection: 'A counterargument.', response: 'A response.', doubt: 'An assumption could be false.' }
const advocate = { ...common, position: 'The act was justified given the danger.', points: [claim, claim, claim], closing: 'The judges must decide.' }
const judge = { ...common, verdict: 'JUSTIFIED', principle: 'Protection from harm.', reasons: [claim, claim] }

function stubProvider({ invalidStage, latency = 0 } = {}) {
  const calls = []
  let advocatesComplete = 0
  return {
    calls,
    complete: async request => {
      calls.push(request)
      const isJudge = request.stage === 'judge'
      if (isJudge) assert.equal(advocatesComplete, 4)
      if (latency) await new Promise(resolve => setTimeout(resolve, latency))
      if (!isJudge) advocatesComplete++
      const value = structuredClone(isJudge ? judge : advocate)
      if (request.stage === invalidStage) {
        if (isJudge) value.verdict = 'UNKNOWN'
        else value.points[0].factIds = ['F99']
      }
      return { value, model: request.model, promptTokens: 11, completionTokens: 3, costUsd: 0.0001 }
    }
  }
}
const options = { charge: CASE, profiles: PROFILES, advocateModel: 'fixture/advocate', judgeModel: 'fixture/judge' }
test('runs four independent advocates before three isolated judges and links evidence', async () => {
  const good = stubProvider({ latency: 1 })
  const result = await runPanel({ ...options, complete: good.complete })
  assert.equal(result.ok, true)
  assert.equal(result.advocates.length, 4)
  assert.equal(result.judges.length, 3)
  assert.equal(result.budget.calls.length, 7)
  assert.equal(result.evidence.F01.length, 18)
  assert.equal(good.calls.length, 7)
  const userMessages = good.calls.map(call => call.messages.find(message => message.role === 'user').content)
  assert.equal(new Set(userMessages.slice(0, 4)).size, 1)
  assert.equal(new Set(userMessages.slice(4)).size, 1)
  assert.notEqual(userMessages[0], userMessages[4])
  assert.equal(new Set(good.calls.map(call => call.messages.find(message => message.role === 'system').content)).size, 7)
  assert.ok(!userMessages[4].includes('Protection from harm.'))
})

test('fails closed for unknown evidence and an invalid verdict', async () => {
  for (const stage of ['advocate', 'judge']) {
    const bad = stubProvider({ invalidStage: stage })
    const failed = await runPanel({ ...options, complete: bad.complete })
    assert.equal(failed.ok, false)
    assert.equal(failed.judges, undefined)
    assert.equal(bad.calls.length, stage === 'advocate' ? 4 : 7)
  }
})

test('rejects missing fields, wrong argument counts, and positions or closings over their limits', async () => {
  const invalid = [
    { ...advocate, extra: true },
    { ...advocate, points: advocate.points.slice(1) },
    { ...advocate, position: 'One sentence. Another sentence.' },
    { ...advocate, closing: 'word '.repeat(121) }
  ]
  for (const value of invalid) {
    const calls = []
    const result = await runPanel({ ...options, complete: async request => {
      calls.push(request.stage)
      return { value }
    } })
    assert.deepEqual(calls, Array(4).fill('advocate'))
    assert.equal(result.stage, 'advocate')
    assert.equal(result.budget.calls.length, 4)
    assert.ok(result.budget.calls.every(call => call.promptTokens === null))
    assert.equal(result.judges, undefined)
  }
})
