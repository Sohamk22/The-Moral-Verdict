import { CASE } from './case.mjs'

const byId = id => document.getElementById(id)
const show = (tag, value) => {
  const node = document.createElement(tag)
  if (value !== undefined) node.textContent = String(value)
  return node
}
const field = (label, value) => {
  const line = show('p')
  line.append(show('strong', `${label} `), document.createTextNode(value))
  return line
}

byId('question').textContent = CASE.question
byId('source').textContent = `${CASE.id} · ${CASE.source}`
for (const { label, text } of CASE.record) byId('record').append(field(label, text))
for (const { id, title, text } of CASE.facts) {
  const fact = show('li')
  fact.id = `fact-${id}`
  fact.append(show('strong', `${id} · ${title}`), show('p', text))
  byId('facts').append(fact)
}
for (const { label, text } of CASE.openQuestions) byId('questions').append(show('li', `${label} — ${text}`))

function claims(items) {
  const list = show('ol')
  for (const { text, factIds } of items) {
    const line = show('li', text)
    for (const id of factIds) {
      const link = show('a', id)
      link.href = `#fact-${id}`
      line.append(' ', link)
    }
    list.append(line)
  }
  return list
}

function reasoning(role, label) {
  return [
    field('Strongest objection', role.objection),
    field('Response', role.response),
    field(label, role.doubt)
  ]
}

function renderProtocol(result) {
  for (const judge of result.judges) {
    const card = show('article')
    card.append(show('h3', judge.name), show('p', judge.lens), show('h4', judge.verdict),
      field('Main principle', judge.principle), claims(judge.reasons), ...reasoning(judge, 'What could flip it'))
    byId('rulings').append(card)
  }
  byId('arguments').append(show('h3', 'Advocate arguments'))
  for (const advocate of result.advocates) {
    const details = show('details')
    details.append(show('summary', `${advocate.name} · ${advocate.lens}`),
      field('Position', advocate.position), claims(advocate.points),
      ...reasoning(advocate, 'Material doubt'), field('Closing', advocate.closing))
    byId('arguments').append(details)
  }
}

function renderBudget(budget) {
  if (!budget) return
  const container = byId('budget')
  container.append(show('h3', 'Run usage'), show('p', `Elapsed ${budget.elapsedMs} ms`))
  const table = show('table')
  const headings = table.createTHead().insertRow()
  for (const title of ['Role', 'Model', 'Status', 'Latency', 'Input tokens', 'Output tokens', 'USD']) {
    const th = show('th', title)
    th.scope = 'col'
    headings.append(th)
  }
  const tbody = table.createTBody()
  for (const call of budget.calls) {
    const row = tbody.insertRow()
    const model = call.model ?? `Requested ${call.requestedModel}`
    const cost = typeof call.costUsd === 'number' ? call.costUsd.toFixed(6) : null
    for (const value of [call.name, model, call.status, `${call.elapsedMs} ms`, call.promptTokens, call.completionTokens, cost]) {
      row.insertCell().textContent = value ?? 'Unavailable'
    }
  }
  container.append(table)
}

const failures = {
  charge: 'The official charge sheet could not be validated.',
  configuration: 'The server is missing required runtime configuration.',
  access: 'The run access code was rejected.',
  storage: 'The run record could not be saved.',
  advocate: 'An advocate failed to return a valid argument. No judges were called.',
  judge: 'A judge failed to return a valid ruling. No verdicts are displayed.'
}

byId('run-form').addEventListener('submit', async event => {
  event.preventDefault()
  const button = byId('run-button')
  if (button.disabled) return
  button.disabled = true
  const status = byId('status')
  const results = byId('results')
  status.textContent = 'Deliberating…'
  results.hidden = true
  for (const id of ['rulings', 'arguments', 'budget']) byId(id).replaceChildren()
  try {
    const headers = { 'Content-Type': 'application/json' }
    const token = byId('token').value
    if (token) headers['X-Tribunal-Token'] = token
    const response = await fetch('/api/run', { method: 'POST', headers, body: JSON.stringify({ charge: CASE }) })
    const result = await response.json()
    const id = result.id ? ` Run ${result.id}.` : ''
    if (!response.ok || !result.ok) {
      status.textContent = (failures[result.stage] ?? 'The deliberation failed.') + id
      renderBudget(result.budget)
      results.hidden = !result.budget
      return
    }
    renderProtocol(result)
    renderBudget(result.budget)
    results.hidden = false
    status.textContent = 'The panel completed.' + id
    byId('protocol').focus()
  } catch {
    status.textContent = 'The deliberation failed. Please try again.'
  } finally {
    button.disabled = false
  }
})
