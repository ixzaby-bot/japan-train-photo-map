export const width = 800
export const height = 540

const groves = [
  [60, 67, 118, 50], [223, 34, 82, 29], [555, 49, 104, 40], [743, 103, 97, 50],
  [72, 207, 83, 67], [230, 169, 97, 47], [580, 184, 105, 46], [781, 261, 79, 56],
  [124, 357, 103, 49], [252, 268, 63, 45], [611, 322, 109, 52], [718, 414, 110, 46],
  [85, 464, 82, 37], [268, 484, 63, 31], [539, 474, 62, 54],
]

function trees() {
  let seed = 107
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  return groves.flatMap(([x, y, rx, ry]) => Array.from({ length: 14 }, () => {
    const angle = random() * Math.PI * 2
    const radius = Math.sqrt(random())
    return {
      x: Math.round(x + Math.cos(angle) * radius * rx),
      y: Math.round(y + Math.sin(angle) * radius * ry),
      size: (0.55 + random() * 0.62).toFixed(2),
      kind: random() > 0.45 ? 'fir' : 'tree',
    }
  })).sort((a, b) => a.y - b.y).map(({ x, y, size, kind }) =>
    `<use href="#${kind}" transform="translate(${x} ${y}) scale(${size})"/>`).join('')
}

const ridges = [
  [-9, 90, 1.34, -18], [162, 74, 1.1, 8], [241, 176, 1, -26], [49, 222, 1.2, -16],
  [62, 359, 1.1, 19], [242, 410, 1.05, -13], [568, 69, 1.2, 24], [739, 145, 1.15, 14],
  [617, 223, 1.14, -25], [739, 372, 1.3, 17], [548, 365, 0.88, -17], [714, 518, 1.15, 0],
]

// The river, relief, farms and buildings are scenery drawn in map units.
const river = 'M 516 -45 C 530 -6 438 -2 453 25 S 451 74 434 83 S 404 92 411 106 Q 424 124 386 142 T 394 177 Q 414 196 388 202 T 390 221 Q 417 234 401 251 T 401 277 Q 424 298 411 310 T 407 336 Q 393 363 441 370 T 453 404 Q 437 424 462 435 T 489 452 Q 496 479 478 490 T 528 560'

export function terrain() {
  return `<defs>
    <pattern id="paper-dots" width="13" height="13" patternUnits="userSpaceOnUse">
      <path d="M2 4h.5m7 6h.5" stroke="#4d6340" stroke-linecap="round" opacity=".19"/>
    </pattern>
    <g id="fir">
      <ellipse cy="3" rx="7" ry="2.5" fill="#4d6747" opacity=".22"/>
      <path d="M0 4v-5" stroke="#7a6045" stroke-width="2"/>
      <path d="m0-19 5 8H3l5 9H-8l5-9h-2Z" fill="var(--fir)"/>
      <path d="m0-19 5 8H3l5 9H0Z" fill="#273b30" opacity=".17"/>
    </g>
    <g id="tree">
      <ellipse cy="3" rx="7" ry="2" fill="#52674a" opacity=".2"/>
      <path d="M0 3v-6" stroke="#7b6248" stroke-width="2"/>
      <path d="M-7-6q-4-5 1-8 3-7 9-3 8 0 7 7 0 6-8 7-5 1-9-3Z" fill="var(--tree)"/>
      <path d="M1-16q8-1 9 6 0 6-8 7L0-3q4-8 1-13Z" fill="#45664c" opacity=".22"/>
    </g>
    <g id="ridge">
      <path d="M-103 19q14-29 46-44 30-16 50-35 19-18 42 0 24 24 48 22 26 3 39 26 10 19-5 35-14 18-45 16-24-4-48 9-52 33-103 6-29-10-24-35Z" fill="var(--relief)"/>
      <path d="M-99 22q11-19 44-34 37-20 50-39 17-18 40 4 22 20 50 22 42 11 31 35-8 22-49 18-26-2-44 11-35 24-68 13-44-6-54-30Zm19-1q17-17 46-31 24-14 37-29 11-12 25 2 27 22 52 23 28 6 24 23-9 15-42 11-22 0-42 11-39 22-70 8-25-6-30-18Zm22-1q13-11 35-21 19-10 31-24 9-10 20 3 14 14 40 16 22 5 19 14-4 8-23 8-31-2-50 11-29 15-56 4-17-5-16-11Z" fill="none" stroke="var(--contour)" stroke-width="1"/>
      <path d="M-47 10-14-34 9-4 26-20 51 12Z" fill="var(--peak)"/>
      <path d="m-14-34 16 22-8-3-5 3-5-4-5 3Z" fill="var(--peak-top)"/>
      <path d="m-14-34 23 30 17-16 25 32H0Z" fill="#395d4d" opacity=".17"/>
    </g>
    <g id="farm" fill="var(--field)" stroke="#6f8450" stroke-width="1.3" stroke-linejoin="round">
      <path d="M0 0q24-12 59-7l1 7Q25-4 0 8Zm0 13Q27 0 60 5l1 7Q27 8 0 21Zm0 13q28-13 61-9v7q-32-4-61 10Z"/>
    </g>
    <g id="house">
      <ellipse cx="9" cy="8" rx="15" ry="4" fill="#5e7151" opacity=".18"/>
      <path d="M-7-2 2-10l15 5v13L2 10l-9-5Z" fill="#f1e6bd"/>
      <path d="m-10 0 11-13 20 5-3 8L1-3Z" fill="#a96f56"/>
      <path d="M1-13 21-8 18 0 1-3Z" fill="#ba8063"/>
      <path d="M1 9v-6h4v6m5-5h3v3h-3Z" fill="#756953"/>
    </g>
  </defs>
  <rect x="-200" y="-200" width="1200" height="950" fill="var(--land)"/>
  <g class="scenery">
    <path d="M-20 0h340q-43 47-78 120-30 65 10 105 40 54-19 100-71 67-9 149l-26 70H0Z M555-10h245v550H591q-62-62-22-136 52-61 19-105t-4-91q39-52-1-100T555-10Z" fill="var(--wood)"/>
    ${ridges.map(([x, y, size, angle]) => `<use href="#ridge" transform="translate(${x} ${y}) rotate(${angle}) scale(${size})"/>`).join('')}
    <rect width="800" height="540" fill="url(#paper-dots)"/>
    <path d="${river}" fill="none" stroke="var(--bank)" stroke-width="45"/>
    <path d="${river}" fill="none" stroke="var(--water)" stroke-width="25"/>
    <path d="${river}" fill="none" stroke="#dfefe1" stroke-width="1.8" opacity=".64" stroke-dasharray="14 13"/>
    ${trees()}
    <use href="#farm" transform="translate(270 423) rotate(-12) scale(.8)"/>
    <use href="#farm" transform="translate(303 454) rotate(-12)"/>
    <use href="#farm" transform="translate(555 444) rotate(16) scale(.77)"/>
    <use href="#farm" transform="translate(306 331) rotate(-11) scale(.61)"/>
    <use href="#farm" transform="translate(492 211) rotate(12) scale(.71)"/>
    <use href="#house" x="498" y="77"/><use href="#house" transform="translate(520 83) scale(.72)"/>
    <use href="#house" x="307" y="295"/><use href="#house" transform="translate(328 306) scale(.75)"/>
    <use href="#house" x="462" y="479"/><use href="#house" transform="translate(453 494) scale(.76)"/>
  </g>`
}
