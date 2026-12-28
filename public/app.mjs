import { CASE } from './case.mjs'
import { mountEntrance } from './entrance.mjs'
import { streamHearing } from './hearing-stream.mjs'
import { failureMessage, progressText } from './hearing-status.mjs'

const byId = id => document.getElementById(id)
const make = (tag, content, className) => {
  const node = document.createElement(tag)
  if (content !== undefined) node.textContent = content
  if (className) node.className = className
  return node
}
const roles = [
  { id: 'duty', image: 'kant', name: 'Duty and Right', lens: 'Kant · Judge A', stage: 'judge' },
  { id: 'harm', image: 'mill', name: 'Harm and Liberty', lens: 'Mill · Judge B', stage: 'judge' },
  { id: 'power', image: 'arendt', name: 'Power and Responsibility', lens: 'Arendt · Judge C', stage: 'judge' },
  { id: 'jon', image: 'jon', name: 'Jon Snow', lens: 'Defense · The reluctant protector', group: 'defense', stage: 'advocate' },
  { id: 'tyrion', image: 'tyrion', name: 'Tyrion Lannister', lens: 'Defense · The strategist', group: 'defense', stage: 'advocate' },
  { id: 'daenerys', image: 'daenerys', name: 'Daenerys Targaryen', lens: 'Prosecution · The betrayed queen', group: 'prosecution', stage: 'advocate' },
  { id: 'grey-worm', image: 'greyworm', name: 'Grey Worm', lens: 'Prosecution · The soldier', group: 'prosecution', stage: 'advocate' }
]
const facts = new Set(CASE.facts.map(fact => fact.id))
const cards = new Map()
const displayed = new Set()
let busy = false
let mock = false

function definition(label, value) {
  const row = make('div')
  row.append(make('dt', label), make('dd', value))
  return row
}

byId('question').textContent = CASE.question
byId('act').textContent = CASE.record.find(item => item.label === 'Act')?.text ?? ''
byId('source').textContent = CASE.source
for (const { label, text } of CASE.record) {
  byId('record').append(definition(label, text))
  if (['Defendant', 'Deceased'].includes(label)) byId('parties').append(definition(label, text))
}
for (const { id, title, text } of CASE.facts) {
  const row = make('li')
  row.id = 'fact-' + id
  row.tabIndex = -1
  row.append(make('strong', id + ' · ' + title), document.createTextNode(' — ' + text))
  byId('facts').append(row)
}
for (const { label, text } of CASE.openQuestions) {
  const row = make('li')
  row.append(make('strong', label), document.createTextNode(' — ' + text))
  byId('questions').append(row)
}

function mountCards() {
  for (const role of roles) {
    const card = make('article', undefined, 'panel-card ' + role.stage)
    card.id = 'role-' + role.id
    const header = make('div', undefined, 'card-head')
    const image = make('img', undefined, 'portrait')
    image.src = '/courtroom/' + role.image + '.webp'
    image.alt = ''
    image.loading = 'lazy'
    image.width = 55
    image.height = 65
    const heading = make('div')
    heading.append(make('h3', role.name), make('p', role.lens))
    header.append(image, heading)
    const state = make('p', 'Waiting', 'card-status')
    const output = make('div', undefined, 'output')
    output.hidden = true
    card.append(header, state, output)
    byId(role.group ?? 'judge-cards').append(card)
    const seat = make('a', undefined, 'seat')
    seat.href = '#' + card.id
    const shortName = role.stage === 'judge' ? role.lens.split(' · ')[0] : role.name.split(' ')[0]
    const caption = make('small')
    const face = image.cloneNode()
    face.className = 'face'
    seat.append(face, make('strong', role.id === 'grey-worm' ? 'Grey Worm' : shortName), caption)
    byId(role.stage + '-seats').append(seat)
    cards.set(role.id, { card, state, output, role, seat, caption })
  }
}

const stateLabels = {
  waiting: 'Waiting', processing: 'Reading the case', complete: 'Ready',
  sealed: 'Awaiting the other rulings', failed: 'Unavailable', ended: 'Hearing ended'
}

function setState(id, state) {
  const entry = cards.get(id)
  if (!entry) return
  entry.state.textContent = stateLabels[state]
  entry.card.dataset.state = entry.seat.dataset.state = state
  const judge = entry.role.stage === 'judge'
  const labels = {
    waiting: judge ? 'Judge' : entry.role.group === 'defense' ? 'Defense' : 'Prosecution',
    processing: judge ? 'Deliberating' : 'Writing',
    sealed: 'Sealed', complete: judge ? 'Ruled' : 'Filed', failed: 'Failed', ended: 'Stopped'
  }
  entry.caption.textContent = labels[state]
}

function claims(items) {
  const list = make('ol', undefined, 'claims')
  for (const item of items) {
    const row = make('li', item.text)
    for (const id of item.factIds) {
      if (!facts.has(id)) continue
      const link = make('a', id, 'citation')
      link.href = '#fact-' + id
      link.setAttribute('aria-label', 'Read evidence ' + id)
      row.append(' ', link)
    }
    list.append(row)
  }
  return list
}

function more(label) {
  const details = make('details')
  details.append(make('summary', label))
  return details
}

function renderRole(value, stage) {
  const entry = cards.get(value.id)
  if (!entry || entry.role.stage !== stage || displayed.has(value.id)) return
  displayed.add(value.id)
  const details = more(stage === 'judge' ? 'Read the reasoning' : 'Read the full brief')
  const fields = make('dl')
  fields.append(definition('Strongest objection', value.objection), definition('Response', value.response),
    definition(stage === 'judge' ? 'What could change the ruling' : 'Material doubt', value.doubt))
  if (stage === 'judge') {
    entry.output.append(make('p', value.verdict, 'verdict'), make('p', value.principle))
    details.append(make('strong', 'Reasons'), claims(value.reasons), fields)
  } else {
    entry.output.append(make('p', value.position))
    details.append(make('strong', 'Arguments'), claims(value.points), fields, definition('Closing', value.closing))
  }
  entry.output.append(details)
  entry.output.hidden = false
  setState(value.id, 'complete')
}

function usage(budget) {
  if (!budget) return
  const content = byId('usage-content')
  content.replaceChildren()
  const calls = budget.attempts ?? budget.calls ?? []
  const costs = calls.map(call => call.costUsd).filter(Number.isFinite)
  if (costs.length) {
    const sum = costs.reduce((total, cost) => total + cost, 0)
    content.append(make('p', 'Reported cost: $' + sum.toFixed(5) + (costs.length < calls.length ? ' (partial)' : '')))
  }
  if (Number.isFinite(budget.elapsedMs)) content.append(make('p', 'Elapsed: ' + (budget.elapsedMs / 1000).toFixed(1) + ' seconds'))
  if (calls.length) {
    const table = make('table')
    const heading = table.createTHead().insertRow()
    for (const title of ['Role', 'Model', 'Input tokens', 'Output tokens', 'Cost']) {
      const cell = make('th', title)
      cell.scope = 'col'
      heading.append(cell)
    }
    const body = table.createTBody()
    for (const call of calls) {
      const row = body.insertRow()
      const id = call.roleId ?? call.id
      for (const item of [cards.get(id)?.role.name ?? id, call.model ?? call.requestedModel,
        call.promptTokens, call.completionTokens, Number.isFinite(call.costUsd) ? '$' + call.costUsd.toFixed(5) : null]) {
        row.insertCell().textContent = item ?? '—'
      }
    }
    content.append(table)
  }
  byId('usage').hidden = !content.childElementCount
}

function reset() {
  displayed.clear()
  byId('positions').replaceChildren()
  byId('bench-source').textContent = 'THE BENCH'
  byId('see-rulings').hidden = true
  mock = false
  for (const [id, entry] of cards) {
    setState(id, 'waiting')
    entry.output.hidden = true
    entry.output.replaceChildren()
  }
  byId('usage').hidden = true
  byId('recording-link').hidden = true
}

function notice(message) {
  byId('status').textContent = (mock ? 'Local verification fixture · ' : '') + message
}

function handleEvent(event) {
  if (event.type === 'start') mock = event.source === 'mock'
  if (event.type === 'role') {
    const sealed = event.status === 'complete' && event.stage === 'judge'
    setState(event.roleId, sealed ? 'sealed' : event.status)
    if (event.stage === 'advocate' && event.brief) {
      renderRole(event.brief, 'advocate')
      const entry = cards.get(event.roleId)
      const link = make('a', undefined, 'position')
      link.href = '#' + entry.card.id
      link.append(make('strong', entry.role.name), make('span', event.brief.position))
      link.addEventListener('click', () => { entry.output.querySelector('details').open = true })
      byId('positions').append(link)
    }
  }
  if (event.type === 'stage' || event.type === 'role') {
    const states = roles.filter(role => role.stage === event.stage)
      .map(role => cards.get(role.id).card.dataset.state)
    notice(progressText(event.stage, states))
  }
}

function end(result, mode) {
  usage(result.budget)
  if (!result.ok) {
    for (const [id, entry] of cards) {
      if (['sealed', 'waiting', 'processing'].includes(entry.card.dataset.state)) setState(id, 'ended')
    }
    notice(failureMessage(result))
    return
  }
  mock = result.source === 'mock'
  for (const brief of result.advocates) renderRole(brief, 'advocate')
  for (const ruling of result.judges) renderRole(ruling, 'judge')
  const date = result.recordedAt && new Date(result.recordedAt)
  const version = mode === 'single' ? 'Version 1' : 'Version 2'
  notice(date ? version + ' · Recorded ' + date.toLocaleString() : version + ' · The three independent rulings are ready below.')
  const source = date ? 'Recorded ' + date.toLocaleString() : mock ? 'Local verification fixture' : 'Live hearing'
  byId('bench-source').textContent = version + ' · ' + source
  byId('see-rulings').hidden = false
  const panel = byId('proceedings').getBoundingClientRect()
  if (date || (panel.top > -100 && panel.top < innerHeight && panel.bottom > 0)) {
    byId('rulings').scrollIntoView()
  }
  if (result.source === 'live' && result.id) {
    const link = byId('recording-link')
    link.href = '?' + new URLSearchParams({ mode, replay: result.id }) + '#hearing'
    link.hidden = false
  }
}

const linked = new URLSearchParams(location.search)
if (linked.get('mode') === 'multi') byId('versions').querySelector('[value="multi"]').checked = true

async function start(replay) {
  if (busy) return
  const mode = byId('versions').querySelector(':checked').value
  busy = true
  byId('versions').disabled = byId('run-button').disabled = byId('replay').disabled = true
  reset()
  const started = Date.now()
  const elapsed = byId('elapsed')
  elapsed.hidden = replay
  elapsed.textContent = '0s'
  const timer = !replay && setInterval(() => {
    elapsed.textContent = Math.floor((Date.now() - started) / 1000) + 's'
  }, 1000)
  byId('run-button').textContent = replay ? 'Loading recording…' : 'Hearing in progress…'
  if (!replay) byId('proceedings').scrollIntoView({ block: 'center' })
  notice(replay ? 'Looking for a completed hearing…' : 'Opening the hearing…')
  try {
    let result
    if (replay) {
      const params = new URLSearchParams({ mode })
      if (linked.get('mode') === mode && linked.has('replay')) params.set('id', linked.get('replay'))
      result = await fetch('/api/run?' + params).then(response => response.json())
    } else {
      result = await streamHearing({ mode, charge: CASE, onEvent: handleEvent })
    }
    end(result, mode)
  } catch {
    end({ ok: false, stage: 'connection' }, mode)
  } finally {
    clearInterval(timer)
    elapsed.hidden = true
    byId('run-button').textContent = 'Start the hearing'
    busy = false
    byId('versions').disabled = byId('run-button').disabled = byId('replay').disabled = false
  }
}

mountEntrance(byId('entrance'))
mountCards()
reset()
if (linked.has('replay')) start(true)
if (location.hash.startsWith('#fact-')) byId('charge-details').open = true
byId('run-form').addEventListener('submit', event => { event.preventDefault(); start(false) })
byId('replay').addEventListener('click', () => start(true))
document.addEventListener('click', event => {
  const citation = event.target.closest('a.citation')
  if (citation) byId('charge-details').open = true
})

const chapters = [...document.querySelectorAll('nav a[href^="#"]')]
function highlight() {
  const current = chapters.filter(link => byId(link.hash.slice(1)).getBoundingClientRect().top <= 160).at(-1)
  for (const link of chapters) {
    if (link === current) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
window.addEventListener('scroll', highlight, { passive: true })
highlight()
