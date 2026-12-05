import islands from './data/japan-ne50.json'
import type { Coordinate, Journey } from './data/oigawa'
import type { Point } from './rail'
import { terrain } from './terrain'

type Project = (coordinate: Coordinate) => Point

function labels(project: Project, entries: [string, number, number][], style: string) {
  return entries.map(([label, lon, lat]) => {
    const { x, y } = project([lon, lat])
    return `<text x="${x}" y="${y}" class="${style}">${label}</text>`
  }).join('')
}

function regional(project: Project) {
  const coast = islands.flatMap((island) => island.map((ring) =>
    `M${ring.map(([lon, lat]) => {
      const { x, y } = project([lon, lat])
      return `${x.toFixed(1)},${y.toFixed(1)}`
    }).join('L')}Z`)).join(' ')
  const peaks: Coordinate[] = [
    [139.47, 36.9], [139.71, 37.33], [139.98, 37.80], [140.21, 38.20],
    [140.24, 38.65], [140.47, 39.10], [140.78, 39.91], [140.66, 40.39],
    [141.62, 39.45], [140.0, 38.95], [140.95, 41.98], [141.39, 42.32],
  ]
  return `<defs>
  <clipPath id="regional-coast"><path d="${coast}" fill-rule="evenodd"/></clipPath>
  <pattern id="regional-water" width="37" height="28" patternUnits="userSpaceOnUse">
    <path d="M2 12q4-3 8 0t8 0" fill="none" stroke="#4e9591" opacity=".29"/>
  </pattern>
  <pattern id="regional-field" width="16" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)">
    <path d="M2 2h7v6H2Z" fill="var(--field)" opacity=".25"/>
  </pattern>
  <g id="regional-peak">
    <ellipse rx="22" ry="13" fill="var(--wood)"/>
    <path d="m-17 5 11-18 9 12 6-9 12 15Z" fill="var(--peak)"/>
    <path d="m-6-13 6 8-6-2-4 1Z" fill="var(--peak-top)"/>
  </g>
  </defs>
  <rect x="-1600" y="-1200" width="4000" height="3200" fill="var(--water)"/>
  <rect x="-1600" y="-1200" width="4000" height="3200" fill="url(#regional-water)"/>
  <path d="${coast}" fill="var(--land)" stroke="var(--bank)" stroke-width="6" fill-rule="evenodd"/>
  <g clip-path="url(#regional-coast)">
    <rect x="-1000" y="-900" width="2600" height="2200" fill="url(#regional-field)"/>
    ${peaks.map((point, index) => {
      const { x, y } = project(point)
      return `<use href="#regional-peak" transform="translate(${x} ${y}) scale(${index % 3 === 0 ? 1.2 : .82})"/>`
    }).join('')}
  </g>
  ${labels(project, [['日本海', 137.8, 39.2], ['太平洋', 143.1, 37.7]], 'regional-water-label')}
  ${labels(project, [['北海道', 142.2, 42.28], ['東北', 139.6, 38.9]], 'regional-land-label')}`
}

function city(project: Project) {
  const parks: [Coordinate, number, number][] = [
    [[139.696, 35.674], 26, 16], [[139.71, 35.686], 23, 13],
    [[139.774, 35.715], 13, 21], [[139.752, 35.685], 24, 29],
  ]
  const bay = [[139.755, 35.62], [139.758, 35.64], [139.765, 35.65],
    [139.777, 35.641], [139.785, 35.654], [139.795, 35.653],
    [139.829, 35.645], [139.85, 35.62], [139.85, 35.595], [139.742, 35.59]] as Coordinate[]
  const river = [[139.733, 35.754], [139.757, 35.747], [139.777, 35.732],
    [139.79, 35.717], [139.794, 35.703], [139.793, 35.685],
    [139.787, 35.673], [139.781, 35.663], [139.785, 35.646]] as Coordinate[]
  const points = (coordinates: Coordinate[]) => coordinates.map((coordinate) => {
    const { x, y } = project(coordinate)
    return `${x},${y}`
  }).join(' ')
  return `<defs>
    <pattern id="city-blocks" width="72" height="61" patternUnits="userSpaceOnUse" patternTransform="rotate(11)">
      <path d="M0 0h72v61H0Z" fill="var(--land)"/>
      <path d="M0 11h72M0 51h72M17 0v61m41-50v40" stroke="#fff9e6" opacity=".85" stroke-width="5"/>
      <path d="M23 18h27v26H23ZM2 19h9v23H2Zm61 2h7v20h-7Z" fill="var(--wood)" opacity=".72"/>
      <path d="M27 21h17v8H27Zm1 13h12v7H28Z" fill="#ab9a80" opacity=".44"/>
    </pattern>
    <g id="city-tower">
      <path d="M-12 10 0-26 12 10H7L0-7-7 10Z" fill="#ca694e" stroke="#8a5541" stroke-width="1"/>
      <path d="M-7 0H7m-4-10h-6M0-26v-8" stroke="#ffede0" stroke-width="2"/>
    </g>
  </defs>
  <rect x="-1600" y="-1200" width="4000" height="3200" fill="url(#city-blocks)"/>
  <polygon points="${points(bay)}" fill="var(--water)" stroke="var(--bank)" stroke-width="4"/>
  <polyline points="${points(river)}" fill="none" stroke="var(--water)" stroke-width="11" stroke-linejoin="round"/>
  ${parks.map(([coordinate, rx, ry]) => {
    const { x, y } = project(coordinate)
    return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="var(--tree)" stroke="var(--wood)" stroke-width="4"/>`
  }).join('')}
  ${[[139.7454, 35.6586], [139.8107, 35.7101]].map(([lon, lat], index) => {
    const { x, y } = project([lon, lat])
    return `<use href="#city-tower" transform="translate(${x} ${y}) ${index ? 'scale(.68 1.23)' : ''}"/>`
  }).join('')}
  ${labels(project, [['東京タワー', 139.749, 35.653], ['スカイツリー', 139.811, 35.704],
    ['代々木公園', 139.693, 35.674], ['東京湾', 139.809, 35.615]], 'regional-land-label')}`
}

export function mapScenery(journey: Journey, project: Project) {
  if (journey.theme === 'city') return city(project)
  if (journey.theme === 'regional') return regional(project)
  return `${terrain()}
    <text x="208" y="138" class="land-label">川 根 の 山 々</text>
    <text x="514" y="369" class="river-label" transform="rotate(20 514 369)">大井川</text>`
}
