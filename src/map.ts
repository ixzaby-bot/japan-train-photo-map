import type { Coordinate, Journey } from './data/oigawa'
import { clamp, makeTrack, type Point } from './rail'
import { height, width } from './terrain'
import { mapScenery } from './map-scenery'
import { vehicleArt } from './vehicle'

const svgNamespace = 'http://www.w3.org/2000/svg'

export function createMap(svg: SVGSVGElement, journey: Journey) {
  const cosine = Math.cos(journey.origin[1] * Math.PI / 180)
  function project([lon, lat]: Coordinate): Point {
    return {
      x: width / 2 + (lon - journey.origin[0]) * cosine * journey.scale,
      y: height / 2 - (lat - journey.origin[1]) * journey.scale,
    }
  }

  const points = journey.coordinates.map(project)
  const track = makeTrack(points)
  const tunnel = journey.tunnel?.map((coordinate) => track.nearest(project(coordinate)).progress)
  const tunnelPoint = tunnel && track.at((tunnel[0] + tunnel[1]) * track.length / 2)
  const path = points.map(({ x, y }, i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ')
  const stations = journey.stations.map((station) => {
    const point = project(station.coordinate)
    return { ...station, ...point, ...track.nearest(point) }
  })
  const camera = document.createElementNS(svgNamespace, 'g')
  svg.append(camera)
  camera.innerHTML = `${mapScenery(journey, project)}
    <path class="rail-edge" d="${path}"/>
    <path class="rail-bed" d="${path}"/>
    <path class="rail-sleepers" d="${path}"/>
    <path class="rail-travelled" d="${path}" pathLength="1"/>
    ${tunnel && tunnelPoint ? `<path class="rail-tunnel" d="${path}" pathLength="1"
      stroke-dasharray="0 ${tunnel[0]} ${tunnel[1] - tunnel[0]} 1"/>
      <text x="${tunnelPoint.x - 22}" y="${tunnelPoint.y + 4}" class="tunnel-label" text-anchor="end">青函トンネル</text>` : ''}
    <g class="stations"></g>
    <g class="train" id="map-train" data-vehicle="${journey.id}">${vehicleArt(journey.id)}</g>`
  const marks = camera.querySelector('.stations')!
  const stationLabels: { station: (typeof stations)[number]; text: SVGTextElement; featured: boolean }[] = []
  let onStation = (_progress: number) => {}
  for (const [stationIndex, station] of stations.entries()) {
    const group = document.createElementNS(svgNamespace, 'g')
    const label = journey.featured.includes(station.name)
    const index = journey.featured.indexOf(station.name)
    group.setAttribute('transform', `translate(${station.x} ${station.y})`)
    group.setAttribute('class', label ? 'station featured' : 'station')
    group.setAttribute('data-station', station.name)
    group.innerHTML = `<title></title><circle r="${label ? 7 : 3.7}"/>`
    group.querySelector('title')!.textContent = station.name
    const left = (label ? index : stationIndex) % 2 === 0
    const text = document.createElementNS(svgNamespace, 'text')
    text.setAttribute('x', left ? '-14' : '14')
    text.setAttribute('y', '5')
    text.setAttribute('text-anchor', left ? 'end' : 'start')
    text.textContent = station.name
    group.append(text)
    stationLabels.push({ station, text, featured: label })
    group.addEventListener('click', () => onStation(station.progress))
    marks.append(group)
  }
  const train = camera.querySelector('.train')!
  const travelled = camera.querySelector<SVGPathElement>('.rail-travelled')!
  let zoom = 1
  let center = { x: width / 2, y: height / 2 }
  let following = false
  let position = track.at(0)
  let progress = 0

  function updateLabels() {
    const shown = stationLabels.filter((entry) => entry.featured).map((entry) => entry.station)
    for (const { featured, station, text } of stationLabels) {
      const visible = featured || (journey.theme !== 'valley' && zoom >= 1.6
        && shown.every((other) => Math.hypot(other.x - station.x, other.y - station.y) * zoom > 40))
      text.style.display = visible ? '' : 'none'
      if (journey.theme !== 'valley') {
        text.setAttribute('x', String((text.getAttribute('text-anchor') === 'end' ? -9 : 9) / zoom))
        text.setAttribute('y', String(5 / zoom))
      }
      if (visible && !featured) shown.push(station)
    }
  }
  updateLabels()

  function trackPoint(distance: number) {
    return track.at(journey.loop ? (distance % track.length + track.length) % track.length : distance)
  }

  function frameCamera() {
    if (following) center = position
    camera.setAttribute('transform', `translate(${width / 2} ${height / 2}) scale(${zoom}) translate(${-center.x} ${-center.y})`)
  }

  function move(fraction: number) {
    progress = fraction
    const distance = progress * track.length
    position = trackPoint(distance)
    const tangent = journey.theme === 'regional' ? 2.4 : 3
    const previous = trackPoint(distance - tangent)
    const next = trackPoint(distance + tangent)
    const angle = Math.atan2(next.y - previous.y, next.x - previous.x) * 180 / Math.PI
    // The sprite's base drawing points right. Mirroring across its own axis keeps windows upright.
    const look = Math.abs(angle) > 90 ? ' scale(1 -1)' : ''
    const size = journey.theme === 'valley' ? 0.83 : 0.85 / zoom
    train.setAttribute('transform', `translate(${position.x} ${position.y}) scale(${size}) rotate(${angle})${look}`)
    travelled.style.strokeDasharray = `${progress} 1`
    if (following) frameCamera()
    const inTunnel = Boolean(tunnel && progress >= tunnel[0] && progress <= tunnel[1])
    train.classList.toggle('in-tunnel', inTunnel)
    return inTunnel
  }

  function resize(narrow: boolean) {
    svg.setAttribute('viewBox', narrow ? '135 0 530 540' : `0 0 ${width} ${height}`)
  }

  return {
    stations,
    move,
    resize,
    selectStation: (callback: typeof onStation) => { onStation = callback },
    zoom(delta: number) {
      zoom = clamp(zoom + delta, 1, journey.theme === 'valley' ? 2.5 : 4.5)
      if (!following && journey.theme !== 'valley') center = zoom > 1 ? position : { x: width / 2, y: height / 2 }
      camera.style.setProperty('--map-zoom', String(zoom))
      frameCamera()
      updateLabels()
      move(progress)
    },
    follow(active: boolean) {
      following = active
      zoom = active ? (journey.theme === 'regional' ? 2.65 : 1.65) : 1
      center = { x: width / 2, y: height / 2 }
      camera.style.setProperty('--map-zoom', String(zoom))
      frameCamera()
      updateLabels()
      move(progress)
    },
  }
}
