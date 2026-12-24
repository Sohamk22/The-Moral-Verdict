import { performance } from 'node:perf_hooks'

export const MAX_COMPLETION_TOKENS = 1200
export const MAX_REQUEST_BYTES = 24_576
export const PRICE_CEILINGS = { prompt: 0.5, completion: 2, request: 0 }
export const MAX_ATTEMPT_ESTIMATE = (MAX_REQUEST_BYTES * PRICE_CEILINGS.prompt + MAX_COMPLETION_TOKENS * PRICE_CEILINGS.completion) / 1_000_000

export class HearingError extends Error {
  constructor(code, transient = false) {
    super(code)
    this.code = code
    this.transient = transient
  }
}

export function hearingLimits(env) {
  const dollars = Number(env.TRIBUNAL_RUN_BUDGET_USD ?? 0.13)
  const dailyRuns = Number(env.TRIBUNAL_DAILY_RUNS ?? 8)
  if (!Number.isFinite(dollars) || dollars < 7 * MAX_ATTEMPT_ESTIMATE || dollars > 1
      || !Number.isInteger(dailyRuns) || dailyRuns < 1 || dailyRuns > 32) {
    throw new HearingError('configuration')
  }
  return { dollars, dailyRuns }
}

export function createBudget(dollars, signal, onEvent) {
  const attempts = []
  let outstanding = 0
  let accounted = 0
  let retried = false

  function reserve(ceiling) {
    if (signal.aborted) throw new HearingError('timeout')
    if (attempts.length >= 8 || accounted + outstanding + ceiling > dollars) throw new HearingError('budget')
    outstanding += ceiling
    const start = performance.now()
    const slot = { elapsedMs: 0, status: 'running' }
    attempts.push(slot)
    return (call) => {
      outstanding -= ceiling
      const reported = Number.isFinite(call.costUsd) && call.costUsd >= 0
      accounted += reported ? call.costUsd : ceiling
      Object.assign(slot, call, { elapsedMs: Math.round(performance.now() - start) })
      onEvent({ type: 'attempt', attempt: { ...slot } })
    }
  }

  function retry(error) {
    if (retried || !error?.transient || signal.aborted) return false
    retried = true
    return true
  }

  return { reserve, retry, snapshot: () => ({ limitUsd: dollars, accountedUsd: accounted, attempts }) }
}
