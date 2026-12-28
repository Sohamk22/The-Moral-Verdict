const messages = Object.freeze({
  configuration: 'Live hearings are unavailable until the server is configured. You can still play a saved hearing.',
  credits: 'OpenRouter credits are unavailable. Saved hearings are still available.',
  credentials: 'The server’s OpenRouter credential was rejected.',
  daily_limit: 'Today’s live hearing limit was reached. You can still play a saved hearing.',
  rate_limit: 'The model provider is busy. You can try again in a moment.',
  budget: 'The hearing reached its run budget.',
  timeout: 'The hearing reached its time limit. Any completed briefs are still below.',
  no_replay: 'No completed recording is available for this version yet.',
  storage: 'The hearing could not be saved or loaded.',
  models: 'The hearing did not receive the configured number of distinct models.',
  invalid_output: 'A participant returned an invalid brief or ruling. Any validated briefs are still below.',
  provider: 'A model call failed. Any validated briefs are still below.',
  connection: 'The connection was interrupted. Check recordings before starting another hearing.'
})

export function failureMessage(result) {
  if (Object.hasOwn(messages, result.stage)) return messages[result.stage]
  const issue = result.budget?.calls?.find(call => Object.hasOwn(messages, call.issue))?.issue
  return messages[issue] ?? 'The hearing ended without a complete panel. Any validated briefs are still below.'
}

export function progressText(stage, states) {
  const completed = states.filter(state => state === 'complete' || state === 'sealed').length
  const total = states.length
  const failed = states.filter(state => state === 'failed').length
  const label = stage === 'advocate' ? 'Preparing briefs' : 'Deliberating'
  const message = `${label} · ${completed} of ${total} ${stage === 'advocate' ? 'ready' : 'sealed'}`
  return failed > 0 ? `${message} · ${failed} unavailable` : message
}
