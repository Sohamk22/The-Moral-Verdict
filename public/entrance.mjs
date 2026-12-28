export function mountEntrance(hero) {
  if (!hero || location.hash || new URLSearchParams(location.search).has('replay')
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const action = hero.querySelector('#entrance-action')
  const skip = hero.querySelector('#entrance-skip')
  const label = action.querySelector('[data-entrance-label]')
  const firstDoor = hero.querySelector('.door-left')
  const plainClick = event => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey

  hero.dataset.entrance = 'closed'
  label.textContent = 'Enter the Tribunal'
  skip.textContent = 'Skip the entrance'
  skip.href = '#hearing'
  let timer, initialScroll

  function finish() {
    clearTimeout(timer)
    const follow = hero.dataset.entrance === 'opening' && !location.hash
      && Math.abs(window.scrollY - initialScroll) < 12
    hero.dataset.entrance = 'open'
    label.textContent = 'Go to the hearing'
    skip.textContent = 'Read the charge'
    skip.href = '#charge'
    if (follow) {
      location.hash = 'hearing'
      document.getElementById('hearing').focus({ preventScroll: true })
    }
  }

  action.addEventListener('click', event => {
    if (!plainClick(event) || hero.dataset.entrance === 'open') return
    event.preventDefault()
    if (hero.dataset.entrance === 'opening') return
    initialScroll = window.scrollY
    hero.dataset.entrance = 'opening'
    timer = setTimeout(finish, 1750)
  })
  firstDoor.addEventListener('transitionend', event => {
    if (event.propertyName === 'transform' && hero.dataset.entrance === 'opening') finish()
  })
  skip.addEventListener('click', event => {
    if (plainClick(event) && hero.dataset.entrance !== 'open') setTimeout(finish, 0)
  })
}
