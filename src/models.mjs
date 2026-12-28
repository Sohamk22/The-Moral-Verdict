export function modelPlan(mode, env = process.env) {
  const models = {
    jon: 'openai/gpt-4.1-mini',
    tyrion: 'google/gemini-3.1-flash-lite',
    daenerys: 'mistralai/mistral-large-2512',
    'grey-worm': 'qwen/qwen3-235b-a22b-2507',
    duty: 'deepseek/deepseek-chat',
    harm: 'meta-llama/llama-4-maverick',
    power: 'openai/gpt-4o-mini',
  };

  if (!['single', 'multi'].includes(mode)) throw new Error('Invalid mode')
  const roles = Object.keys(models)
  const ids = mode === 'single'
    ? roles.map(() => (env.TRIBUNAL_SINGLE_MODEL ?? models.jon).trim().toLowerCase())
    : env.TRIBUNAL_MODELS?.split(',').map(id => id.trim().toLowerCase()) ?? Object.values(models)
  const modelId = /^[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._-]*$/
  if (ids.length !== roles.length || ids.some(id => !modelId.test(id) || /\/(auto|free)$/.test(id))
      || (mode === 'multi' && new Set(ids).size !== roles.length)) throw new Error('Invalid model configuration')
  return Object.fromEntries(roles.map((role, index) => [role, ids[index]]))
}
