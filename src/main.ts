import './style.css'
import { version } from '../package.json'
import { journeys } from './data/journeys'
import type { Journey } from './data/oigawa'
import { icon } from './icons'
import { mountJourney } from './journey'
import { mountOverview, overviewMarkup, routeHref, zoomIntoRoute } from './overview'

document.querySelector('#app')!.innerHTML = `
  <header class="site-header">
    <div class="header-inner">
      <div class="brand">
        <span class="brand-mark">${icon('rail')}</span>
        <div><span class="brand-name">全国列車真館</span><span class="brand-subtitle" lang="en">Japan Train Photo Map</span></div>
      </div>
      <div class="header-meta">
        <a class="header-link" href="#overview-credits">地図・素材の出典</a>
        <span class="alpha-label" title="v${version}">α版・開発中</span>
      </div>
    </div>
  </header>
  ${overviewMarkup()}
  <main id="journey" hidden></main>
  <div class="route-whiteout" aria-hidden="true"></div>`

const overviewScreen = document.querySelector<HTMLElement>('#overview')!
const journeyScreen = document.querySelector<HTMLElement>('#journey')!
const headerLink = document.querySelector<HTMLAnchorElement>('.header-link')!
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const narrow = matchMedia('(max-width: 650px)')
const overview = mountOverview(overviewScreen, motion)
let routeController: ReturnType<typeof mountJourney> | undefined
let loadedRoute: Journey | undefined
let transition: AbortController | undefined

function findRoute(id: string | null | undefined) {
  return journeys.find((route) => route.id === id)
}

function routeInLocation() {
  return findRoute(new URLSearchParams(location.search).get('route'))
}

function showScreen(route: Journey | undefined, focus: boolean, start = true) {
  if (route) {
    overview.stop()
    overview.highlight(route)
    if (loadedRoute !== route) {
      routeController?.stop()
      routeController = mountJourney(journeyScreen, route, motion)
      routeController.resize(narrow.matches)
      loadedRoute = route
    }
  } else if (!journeyScreen.hidden) {
    routeController?.stop()
  }
  overviewScreen.hidden = Boolean(route)
  journeyScreen.hidden = !route
  headerLink.href = route ? '#credits' : '#overview-credits'
  document.title = `全国列車真館｜${route?.name ?? '日本の鉄道旅'}`
  if (focus || !start) window.scrollTo(0, 0)
  if (focus) {
    const target = route ? journeyScreen.querySelector<HTMLElement>('#journey-title')! : overview.link
    target.focus({ preventScroll: true })
  }
  if (start) {
    if (route) routeController?.start()
    else overview.start()
  }
}

function isPlainClick(event: MouseEvent) {
  return event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
}

overviewScreen.addEventListener('click', async (event) => {
  if (!isPlainClick(event)) return
  const choice = (event.target as Element).closest<HTMLElement | SVGElement>('a[data-route]')
  const route = findRoute(choice?.dataset.route)
  if (!route) return
  event.preventDefault()
  if (transition || routeInLocation()) return
  history.pushState(null, '', routeHref(route))
  overview.highlight(route)
  overview.stop()
  if (motion.matches) {
    showScreen(route, true)
    return
  }
  transition = new AbortController()
  try {
    await zoomIntoRoute(route, () => showScreen(route, false, false), transition.signal)
  } finally {
    transition = undefined
    showScreen(routeInLocation(), true)
  }
})

journeyScreen.addEventListener('click', (event) => {
  if (!isPlainClick(event) || !(event.target as Element).closest('.overview-back')) return
  event.preventDefault()
  history.pushState(null, '', location.pathname)
  transition?.abort()
  showScreen(undefined, true)
})

window.addEventListener('popstate', () => {
  if (transition) {
    transition.abort()
    return
  }
  const route = routeInLocation()
  if (route ? !journeyScreen.hidden && loadedRoute === route : journeyScreen.hidden) return
  showScreen(route, true)
})

motion.addEventListener('change', ({ matches }) => {
  if (matches) {
    transition?.abort()
    overview.stop()
    routeController?.reduceMotion()
  } else if (journeyScreen.hidden) {
    overview.start()
  }
})
narrow.addEventListener('change', ({ matches }) => {
  overview.resize(matches)
  routeController?.resize(matches)
})
overview.resize(narrow.matches)
showScreen(routeInLocation(), false)
