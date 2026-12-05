import { journey as oigawa, type Coordinate, type Journey, type Scene, type Station } from './oigawa'
import network from './network-n02.json' with { type: 'json' }

const sections = network.sections
type SectionKey = keyof typeof sections

export const railwaySections = sections

function routeGeometry(keys: SectionKey[], names?: string[], loop = false) {
  const coordinates: Coordinate[] = []
  const stations = new Map<string, Station>()
  for (const key of keys) {
    const section = sections[key]
    for (const [lon, lat] of section.coordinates) {
      const last = coordinates.at(-1)
      if (!last || last[0] !== lon || last[1] !== lat) coordinates.push([lon, lat])
    }
    for (const { id, name, coordinate: [lon, lat] } of section.stations) {
      if (!stations.has(name)) stations.set(name, { id, name, coordinate: [lon, lat] })
    }
  }
  if (loop) coordinates.push(coordinates[0])
  return { coordinates, stations: names?.map((name) => stations.get(name)!) ?? [...stations.values()] }
}

function scenery(items: [string, string, string, string?][]): Scene[] {
  return items.map(([station, title, description, location], quadrant) => ({ station, title, description, quadrant, location }))
}

export const journeySections = {
  hayabusa: ['tohoku-south', 'tohoku-north', 'hokkaido'],
  komachi: ['tohoku-south', 'tazawako', 'ou'],
  yamanote: ['yamanote-south', 'yamanote-west', 'yamanote-east'],
} as const satisfies Record<string, readonly SectionKey[]>

const jr = { operatorName: 'JR東日本', theme: 'regional' } as const

export const journeys: Journey[] = [
  oigawa,
  {
    ...jr,
    ...routeGeometry([...journeySections.hayabusa]),
    id: 'hayabusa', name: 'はやぶさ', lines: '東北・北海道新幹線', region: 'E5系・東北から北海道へ',
    operatorUrl: 'https://www.jreast.co.jp/train/shinkan/e5.html',
    lead: '東北を北へ。海の下をくぐって北海道へ。',
    color: '#127967', mapPin: [140.74, 41.32],
    featured: ['東京', '仙台', '盛岡', '新青森', '新函館北斗'],
    scenes: scenery([
      ['東京', '北へ走るはやぶさ', '緑の車体にピンクの帯。東京を出て北へ向かいます。'],
      ['宇都宮', '東北の田園と山並み', '田んぼの向こうに、東北の山が幾重にも連なります。', '東北のイメージ'],
      ['奥津軽いまべつ', '津軽海峡を越えて', '青函トンネルを通り、海の向こうの北海道へ。', '津軽海峡のイメージ'],
      ['木古内', '北海道の大地', 'のびやかな景色の先に、新函館北斗が待っています。', '北海道のイメージ'],
    ]),
    seconds: 105, origin: [140.4, 38.8], scale: 67,
    tunnel: [[140.407, 41.198], [140.328, 41.595]],
  },
  {
    ...jr,
    ...routeGeometry([...journeySections.komachi], [
      '東京', '上野', '大宮', '仙台', '盛岡', '雫石', '田沢湖', '角館', '大曲', '秋田',
    ]),
    id: 'komachi', name: 'こまち', lines: '東北・秋田新幹線', region: 'E6系・東北から秋田へ',
    operatorUrl: 'https://www.jreast.co.jp/train/shinkan/e6.html',
    lead: '盛岡から西へ。山を越えて秋田へ。',
    color: '#ad3b45', mapPin: [140.035, 39.72],
    featured: ['東京', '仙台', '盛岡', '田沢湖', '秋田'],
    scenes: scenery([
      ['東京', '赤いこまちの出発', '赤い先頭車が、東京から秋田へ向かいます。'],
      ['仙台', '広がる東北の田園', '田んぼを抜け、列車は盛岡へ向かいます。', '東北のイメージ'],
      ['盛岡', '盛岡から山あいへ', '盛岡を出ると西へ。列車は緑の山あいに入ります。'],
      ['角館', '秋田の里を走る', '山の間を抜け、ゆるやかに広がる秋田の平野へ。', '秋田のイメージ'],
    ]),
    seconds: 88, origin: [140.1, 37.75], scale: 100,
  },
  {
    ...routeGeometry([...journeySections.yamanote], [
      '東京', '有楽町', '新橋', '浜松町', '田町', '高輪ゲートウェイ', '品川', '大崎', '五反田', '目黒',
      '恵比寿', '渋谷', '原宿', '代々木', '新宿', '新大久保', '高田馬場', '目白', '池袋', '大塚',
      '巣鴨', '駒込', '田端', '西日暮里', '日暮里', '鶯谷', '上野', '御徒町', '秋葉原', '神田',
    ], true),
    id: 'yamanote', name: '山手線', lines: '山手線・外回り', region: 'E235系・東京',
    operatorName: 'JR東日本', operatorUrl: 'https://www.jreast.co.jp/train/local/e235.html',
    lead: '東京のまちを、黄緑色の電車でぐるり。',
    color: '#517522', mapPin: [139.767, 35.68], theme: 'city', loop: true,
    featured: ['東京', '品川', '渋谷', '新宿', '池袋', '上野'],
    scenes: scenery([
      ['東京', '黄緑の電車で出発', '東京駅を出ると、高いビルの間を進みます。'],
      ['新橋', 'ビルの谷間を抜けて', '見上げるビルと高架の線路。東京のまんなかを走ります。', '東京の街並みのイメージ'],
      ['原宿', '街の中の緑', 'ビルの間から広い緑がのぞき、街の表情が変わります。'],
      ['田端', '街を回って東京駅へ', '線路沿いの街を抜け、列車はもう一度東京駅へ向かいます。'],
    ]),
    seconds: 66, origin: [139.735, 35.684], scale: 3490,
  },
]
