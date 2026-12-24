export function modelPlan(mode, env = process.env) {
  const models = {
    jon: 'openai/gpt-4.1-mini',
    tyrion: 'google/gemini-3.1-flash-lite',
    daenerys: 'mistralai/mistral-5-flash',
    'grey-worm': 'qwen/qwen3.8-flash',
    duty: 'deepseek/deepseek-v4-flash',
    harm: 'z-ai/glm-5.3-flash',
    power: 'nvidia/nemotron-3.5-lightning',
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
