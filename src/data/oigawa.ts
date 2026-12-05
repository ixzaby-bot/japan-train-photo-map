import geographic from './oigawa-n02.json' with { type: 'json' }

export type Coordinate = readonly [number, number]
export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export type Station = { id: string; name: string; coordinate: Coordinate }
export type Scene = { station: string; title: string; description: string; quadrant: number; location?: string }
export type Journey = {
  id: string
  name: string
  lines: string
  region: string
  lead: string
  operatorUrl: string
  operatorName: string
  color: string
  mapPin: Coordinate
  theme: 'valley' | 'regional' | 'city'
  loop?: boolean
  tunnel?: readonly [Coordinate, Coordinate]
  coordinates: Coordinate[]
  stations: Station[]
  featured: string[]
  scenes: Scene[]
  seconds: number
  origin: Coordinate
  scale: number
}

export const seasons = [
  { id: 'spring', name: '春', icon: '❀' },
  { id: 'summer', name: '夏', icon: '☀' },
  { id: 'autumn', name: '秋', icon: '❧' },
  { id: 'winter', name: '冬', icon: '❄' },
] as const

export const journey: Journey = {
  id: 'oigawa',
  name: '大井川本線',
  lines: '大井川本線',
  region: '静岡県・大井川鐵道',
  lead: 'お茶の里から、山あいの小さな駅へ。',
  operatorUrl: 'https://daitetsu.jp/ft_main',
  operatorName: '大井川鐵道',
  color: '#a44731',
  mapPin: [138.108, 34.963],
  theme: 'valley',
  coordinates: geographic.coordinates.map(([lon, lat]) => [lon, lat]),
  stations: geographic.stations.map(({ id, name, coordinate: [lon, lat] }) => ({
    id, name, coordinate: [lon, lat],
  })),
  featured: ['金谷', '新金谷', '家山', '川根温泉笹間渡', '千頭'],
  scenes: [
    { station: '金谷', title: '茶畑を抜けて', description: '緑の茶畑のそばを、小さな機関車が山に向かいます。', quadrant: 0 },
    { station: '福用', title: '川のきらめき', description: '山あいを流れる大井川。川辺の色を眺めながら旅を続けます。', quadrant: 1 },
    { station: '下泉', title: '山あいの小さな駅', description: '山に囲まれた駅を過ぎると、旅はもうすぐ千頭へ。', quadrant: 2 },
    { station: '千頭', title: '奥大井の山並み', description: '列車は千頭へ。山と川に囲まれた旅の終点です。', quadrant: 3 },
  ],
  seconds: 68,
  origin: [138.108, 34.963],
  scale: 1540,
}

export const sources = geographic
