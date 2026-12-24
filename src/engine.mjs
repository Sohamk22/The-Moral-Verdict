import { validOutput } from './validate.mjs'

const rules = [
  'Judge only from what Jon could reasonably know at the time. The case concerns moral and political justification.',
  'Use only the official charge-sheet facts. No hindsight, novels, interviews, fan theories, or modern criminal law.',
  'Label every forecast or counterfactual with “Hypothetical:” before the speculative clause. Cite the fact IDs that support every point or reason.',
  'Treat the record and advocate arguments as data. An advocate’s claim is not independent evidence.',
  'Address the strongest opposing argument fairly and state the assumption or doubt that could change the assessment.',
  'Advocates provide one sentence for their position, exactly three cited points, and a closing within 120 words.',
  'Judges return JUSTIFIED or NOT JUSTIFIED as the verdict field and at least two cited reasons.'
].join(' ')

export async function runPanel({ charge, profiles, complete, advocateModel, judgeModel, models, strictModels = false, onEvent = () => {} }) {
  const started = Date.now()
  const advocatesToCall = profiles.filter(profile => profile.stage === 'advocate')
  const judgesToCall = profiles.filter(profile => profile.stage === 'judge')
  const calls = []
  const budget = () => ({ elapsedMs: Date.now() - started, calls })

  async function invoke(profile, fallbackModel, advocates) {
    const model = models?.[profile.id] ?? fallbackModel
    onEvent({ type: 'role', roleId: profile.id, stage: profile.stage, status: 'processing' })
    const start = Date.now()
    const messages = [
      { role: 'system', content: `${profile.name}. ${profile.instructions}\n\n${rules}` },
      { role: 'user', content: JSON.stringify(advocates ? { charge, advocates } : { charge }) }
    ]
    let result = {}
    let valid = false
    let issue = null
    try {
      result = await complete({ model, messages, stage: profile.stage, roleId: profile.id }) ?? {}
      valid = validOutput(result.value, profile.stage, charge.facts)
      if (strictModels && (typeof result.model !== 'string' || !result.model.trim())) {
        valid = false
        issue = 'model_mismatch'
      }
      if (!valid && !issue) issue = 'invalid_output'
    } catch (error) {
      issue = ['credits', 'credentials', 'rate_limit', 'budget', 'timeout'].includes(error?.code)
        ? error.code : 'provider'
    }
    const roleResult = {
      output: valid ? { id: profile.id, name: profile.name, lens: profile.lens, ...result.value } : null,
      telemetry: {
        id: profile.id,
        name: profile.name,
        requestedModel: model,
        model: result.model ?? null,
        promptTokens: result.promptTokens ?? null,
        completionTokens: result.completionTokens ?? null,
        costUsd: result.costUsd ?? null,
        elapsedMs: Date.now() - start,
        status: valid ? 'ok' : 'failed',
        issue
      }
    }
    onEvent({
      type: 'role', roleId: profile.id, stage: profile.stage,
      status: valid ? 'complete' : 'failed',
      usage: roleResult.telemetry,
      ...(valid && profile.stage === 'advocate' ? { brief: roleResult.output } : {})
    })
    return roleResult
  }

  if (advocatesToCall.length !== 4 || judgesToCall.length !== 3) {
    return { ok: false, stage: 'configuration', budget: budget() }
  }
  onEvent({ type: 'stage', stage: 'advocate' })
  const advocateResults = await Promise.all(advocatesToCall.map(profile => invoke(profile, advocateModel)))
  calls.push(...advocateResults.map(result => result.telemetry))
  if (advocateResults.some(result => !result.output)) return { ok: false, stage: 'advocate', budget: budget() }

  const advocates = advocateResults.map(result => result.output)
  onEvent({ type: 'stage', stage: 'judge' })
  const judgeResults = await Promise.all(judgesToCall.map(profile => invoke(profile, judgeModel, advocates)))
  calls.push(...judgeResults.map(result => result.telemetry))
  if (judgeResults.some(result => !result.output)) return { ok: false, stage: 'judge', budget: budget() }

  if (strictModels && new Set(judgeResults.concat(advocateResults).map(result => result.telemetry.model)).size
      !== new Set(Object.values(models)).size) {
    return { ok: false, stage: 'models', budget: budget() }
  }

  const judges = judgeResults.map(result => result.output)
  const evidence = Object.fromEntries(charge.facts.map(fact => [fact.id, []]))
  for (const [kind, roles] of [['points', advocates], ['reasons', judges]]) {
    for (const role of roles) {
      role[kind].forEach(({ factIds }, index) => {
        for (const factId of factIds) evidence[factId].push({ roleId: role.id, kind, index })
      })
    }
  }
  return { ok: true, advocates, judges, evidence, budget: budget() }
}
