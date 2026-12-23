const sentences = new Intl.Segmenter('en', { granularity: 'sentence' })
const common = ['objection', 'response', 'doubt']
const formats = {
  advocate: [...common, 'position', 'points', 'closing'],
  judge: [...common, 'verdict', 'principle', 'reasons']
}

function hasExactFields(value, fields) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === fields.length && fields.every(key => Object.hasOwn(value, key))
}

function isText(value) {
  return typeof value === 'string' && value.length <= 1500 && value.trim().length > 0
}

export function validOutput(value, stage, facts) {
  if (!Object.hasOwn(formats, stage) || !hasExactFields(value, formats[stage])) return false
  if (!common.every(field => isText(value[field]))) return false

  const advocate = stage === 'advocate'
  const entries = advocate ? value.points : value.reasons
  if (!Array.isArray(entries) || entries.length < (advocate ? 3 : 2) || entries.length > (advocate ? 3 : 5)) return false

  const ids = new Set(facts.map(fact => fact.id))
  const valid = entries.every(entry => {
    if (!hasExactFields(entry, ['text', 'factIds']) || !isText(entry.text)) return false
    const citations = entry.factIds
    return Array.isArray(citations) && citations.length > 0 && new Set(citations).size === citations.length
      && citations.every(id => ids.has(id))
  })
  if (!valid) return false

  if (advocate) {
    return isText(value.position) && [...sentences.segment(value.position.trim())].length === 1
      && isText(value.closing) && value.closing.trim().split(/\s+/u).length <= 120
  }
  return isText(value.principle) && ['JUSTIFIED', 'NOT JUSTIFIED'].includes(value.verdict)
}
