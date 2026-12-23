export function renderEvidence(container, facts, result) {
  const heading = document.createElement('h3')
  heading.textContent = 'Evidence Intelligence Map'
  const list = document.createElement('ul')
  const names = new Map([...result.advocates, ...result.judges].map(role => [role.id, role.name]))
  for (const fact of facts) {
    const item = document.createElement('li')
    const factLink = document.createElement('a')
    factLink.href = `#fact-${fact.id}`
    factLink.textContent = `${fact.id} · ${fact.title}`
    item.append(factLink)

    const references = document.createElement('ul')
    for (const { roleId, kind, index } of result.evidence[fact.id] ?? []) {
      if (!names.has(roleId)) continue
      const targetId = `claim-${roleId}-${kind}-${index}`
      const entry = document.createElement('li')
      const link = document.createElement('a')
      link.href = `#${targetId}`
      link.textContent = `${names.get(roleId)} · ${kind === 'points' ? 'Argument' : 'Reason'} ${index + 1}`
      link.addEventListener('click', () => {
        const target = document.getElementById(targetId)
        const disclosure = target?.closest('details')
        if (disclosure) disclosure.open = true
        target?.focus()
      })
      entry.append(link)
      references.append(entry)
    }
    if (references.children.length) item.append(references)
    else item.append(' · Uncited')
    list.append(item)
  }
  container.append(heading, list)
}
