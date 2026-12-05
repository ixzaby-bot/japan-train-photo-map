import islands from './data/japan-ne50.json'
import { sources, type Journey } from './data/oigawa'
import { journeys } from './data/journeys'

const mapSource = 'https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/'

function project([longitude, latitude]: readonly number[]) {
  return [505 + (longitude - 124) * 25, 570 - (latitude - 24) * 24.5]
}

const coastline = islands.flatMap((polygon) => polygon.map((ring) =>
  `M${ring.map((point) => project(point).map((axis) => axis.toFixed(1)).join(',')).join('L')}Z`,
)).join(' ')

const placeNames = [
  ['北海道', 142.2, 46.1],
  ['東北', 142.4, 39.3],
  ['四国', 133.6, 32.4],
  ['九州', 129.2, 31.1],
  ['沖縄', 127.2, 25.9],
] as const

export const routeHref = (route: Journey) => `?route=${route.id}`

const pinOffsets: Record<string, [number, number]> = {
  oigawa: [-37, 38], hayabusa: [42, -13], komachi: [-39, -18], yamanote: [36, 27],
}

function markerLabel(route: Journey, [dx, dy]: [number, number], className = '') {
  const left = dx < 0
  const labelWidth = route.name.length * 17 + 19
  const hitLeft = left ? dx - labelWidth - 4 : -16
  const hitRight = left ? 16 : dx + labelWidth + 4
  const hitTop = Math.min(-16, dy - 19)
  const hitBottom = Math.max(16, dy + 17)
  return `<g class="${className}">
      <rect class="destination-hit" x="${hitLeft}" y="${hitTop}" width="${hitRight - hitLeft}" height="${hitBottom - hitTop}" rx="10"/>
      <path class="destination-leader" d="M0 0 ${dx} ${dy}"/>
      <rect class="destination-tab" x="${left ? dx - labelWidth : dx}" y="${dy - 14}" width="${labelWidth}" height="26" rx="9"/>
      <text class="destination-label" text-anchor="middle" x="${dx + (left ? -1 : 1) * labelWidth / 2}" y="${dy + 5}">${route.name}</text>
    </g>`
}

function routeMarker(route: Journey) {
  const [x, y] = project(route.mapPin)
  const mobileOffsets: Record<string, [number, number]> = { oigawa: [-24, 73], komachi: [36, 6] }
  const mobile = mobileOffsets[route.id]
  return `<a href="${routeHref(route)}" class="overview-choice" data-route="${route.id}" aria-label="地図から${route.name}へ"
      style="--route-color:${route.color}">
    <g transform="translate(${x} ${y})">
      <circle class="destination-halo" r="22"/>
      ${markerLabel(route, pinOffsets[route.id], mobile ? 'overview-label-wide' : '')}
      ${mobile ? markerLabel(route, mobile, 'overview-label-narrow') : ''}
      <circle class="destination-pin" data-pin="${route.id}" r="9"/>
    </g>
  </a>`
}

function routeLine(route: Journey) {
  const points = route.coordinates.filter((_, index) => index % 8 === 0 || index === route.coordinates.length - 1)
  return points.map((point) => project(point).map((axis) => axis.toFixed(1)).join(',')).join(' ')
}

export function overviewMarkup() {
  return `<main id="overview">
    <h1>日本の鉄道旅</h1>
    <div class="overview-stage">
      <svg class="overview-map" viewBox="0 0 1200 620" preserveAspectRatio="xMidYMid meet" aria-label="日本地図から列車を選ぶ">
        <defs>
          <pattern id="ocean-pattern" width="84" height="63" patternUnits="userSpaceOnUse">
            <path d="M4 34q5-4 10 0t10 0m40-20q3-2 6 0" fill="none" stroke="#6ea8a6" stroke-opacity=".3" stroke-linecap="round"/>
          </pattern>
          <linearGradient id="island-color" x2=".75" y2="1">
            <stop stop-color="#dce8bd"/>
            <stop offset="1" stop-color="#a8c898"/>
          </linearGradient>
        </defs>
        <rect x="-1200" y="-900" width="3600" height="2400" fill="url(#ocean-pattern)"/>
        <path d="${coastline}" fill="none" stroke="#edf1d0" stroke-opacity=".64" stroke-width="11" stroke-linejoin="round"/>
        <path d="${coastline}" class="overview-land" fill-rule="evenodd"/>
        ${placeNames.map(([name, lon, lat]) => {
          const [x, y] = project([lon, lat])
          return `<text class="overview-place" x="${x}" y="${y}">${name}</text>`
        }).join('')}
        <text class="overview-water-label" x="725" y="163">日本海</text>
        <text class="overview-water-label" x="965" y="464">太平洋</text>
        <polyline class="overview-rail" aria-hidden="true"/>
        ${journeys.map(routeMarker).join('')}
      </svg>
      <div class="overview-compass" aria-hidden="true"><span>↑</span> N</div>
      <div class="overview-card">
        <a class="featured-journey" href="${routeHref(journeys[0])}" data-route="oigawa">
          <div class="postcard-image" data-quadrant="0" aria-hidden="true"></div>
          <div class="overview-card-label">
            <span class="overview-card-region"></span>
            <span class="overview-card-title"></span>
            <span class="overview-card-arrow" aria-hidden="true">↗</span>
          </div>
        </a>
        <div class="overview-switch" role="group" aria-label="紹介する列車を切り替える">
          <button id="previous-journey" type="button" aria-label="前の列車">‹</button>
          <span class="overview-count"></span>
          <button id="next-journey" type="button" aria-label="次の列車">›</button>
        </div>
      </div>
    </div>
    <footer id="overview-credits">
      <p>日本地図：<a href="${mapSource}">Natural Earth 1:50m</a>。列車の画像は生成イラスト。</p>
      <p>線路：<a href="${sources.sourceUrl}">国土交通省「国土数値情報（鉄道）2024年度版」</a>を加工（<a href="https://creativecommons.org/licenses/by/4.0/deed.ja">CC BY 4.0</a>）。</p>
    </footer>
  </main>`
}

export function mountOverview(screen: HTMLElement, motion: MediaQueryList) {
  const link = screen.querySelector<HTMLAnchorElement>('.featured-journey')!
  const card = screen.querySelector<HTMLElement>('.overview-card')!
  const art = card.querySelector<HTMLElement>('.postcard-image')!
  const region = card.querySelector('.overview-card-region')!
  const title = card.querySelector('.overview-card-title')!
  const count = card.querySelector('.overview-count')!
  const line = screen.querySelector('.overview-rail')!
  const anchors = screen.querySelectorAll<SVGAElement>('.overview-choice')
  const map = screen.querySelector('.overview-map')!
  let current = 0
  let timer: number | undefined

  function select(index: number) {
    current = (index + journeys.length) % journeys.length
    const route = journeys[current]
    link.href = routeHref(route)
    link.dataset.route = route.id
    art.dataset.art = route.id
    region.textContent = route.region
    title.textContent = route.name
    count.textContent = `${current + 1} / ${journeys.length}`
    for (const anchor of anchors) anchor.classList.toggle('highlighted', anchor.dataset.route === route.id)
    line.setAttribute('points', routeLine(route))
    line.setAttribute('stroke', route.color)
  }

  function stop() {
    window.clearInterval(timer)
    timer = undefined
  }

  function start() {
    if (timer !== undefined || screen.hidden || motion.matches) return
    timer = window.setInterval(() => {
      if (!document.hidden && !card.matches(':hover, :focus-within')) select(current + 1)
    }, 5500)
  }

  card.querySelector('#previous-journey')!.addEventListener('click', () => select(current - 1))
  card.querySelector('#next-journey')!.addEventListener('click', () => select(current + 1))
  select(0)
  return {
    link,
    start,
    stop,
    highlight(route: Journey) { select(journeys.indexOf(route)) },
    resize(narrow: boolean) { map.setAttribute('viewBox', narrow ? '465 -56 650 696' : '0 0 1200 620') },
  }
}

export async function zoomIntoRoute(route: Journey, onWhite: () => void, signal: AbortSignal) {
  const map = document.querySelector<SVGSVGElement>('.overview-map')!
  const marker = document.querySelector(`[data-pin="${route.id}"]`)!.getBoundingClientRect()
  const whiteout = document.querySelector<HTMLElement>('.route-whiteout')!
  const { left, top, width, height } = map.getBoundingClientRect()
  const scale = 5.2
  const x = width / 2 - (marker.left + marker.width / 2 - left) * scale
  const y = height / 2 - (marker.top + marker.height / 2 - top) * scale
  const zoom = map.animate([
    { transform: 'translate(0, 0) scale(1)' },
    { transform: `translate(${x}px, ${y}px) scale(${scale})` },
  ], { duration: 980, easing: 'cubic-bezier(.4, 0, .29, 1)', fill: 'forwards' })
  const cover = whiteout.animate([
    { opacity: 0, offset: 0 }, { opacity: 0, offset: 0.57 }, { opacity: 1, offset: 1 },
  ], { duration: 980, fill: 'forwards' })
  let reveal: Animation | undefined
  const cancel = () => { zoom.cancel(); cover.cancel(); reveal?.cancel() }
  signal.addEventListener('abort', cancel, { once: true })
  whiteout.classList.add('active')
  try {
    await Promise.all([zoom.finished, cover.finished])
    onWhite()
    reveal = whiteout.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 360 })
    cover.cancel()
    await reveal.finished
  } catch (error) {
    if (!signal.aborted) throw error
  } finally {
    cancel()
    signal.removeEventListener('abort', cancel)
    whiteout.classList.remove('active')
  }
}
