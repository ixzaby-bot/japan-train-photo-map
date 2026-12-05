import { seasons, sources, type Journey, type Season } from './data/oigawa'
import { icon } from './icons'
import { createMap } from './map'
import { advanceJourney, clamp, sceneAt } from './rail'

export function mountJourney(screen: HTMLElement, journey: Journey, motion: MediaQueryList) {
  screen.dataset.journey = journey.id
  screen.innerHTML = `
    <a class="overview-back" href="./"><span aria-hidden="true">←</span> 全国地図に戻る</a>
    <section class="intro" aria-labelledby="journey-title">
      <div>
        <p class="region">${icon('pin')} ${journey.region}</p>
        <h1 id="journey-title" tabindex="-1">${journey.name}</h1>
        <p class="lead">${journey.lead}</p>
      </div>
      <div class="seasons" role="group" aria-label="地図の季節">
        ${seasons.map((season) => `<button type="button" data-season="${season.id}" aria-pressed="false"><span aria-hidden="true">${season.icon}</span>${season.name}</button>`).join('')}
      </div>
    </section>
    <div class="journey-layout">
      <section class="map-card" aria-label="列車の地図と操作">
        <div class="map-stage">
          <svg id="rail-map" aria-hidden="true" preserveAspectRatio="xMidYMid slice"></svg>
          <div class="map-note"><span aria-hidden="true">↟</span> N</div>
          <div class="map-tools" role="group" aria-label="地図の表示">
            <button id="zoom-in" type="button" aria-label="地図を拡大" title="地図を拡大">${icon('plus')}</button>
            <button id="zoom-out" type="button" aria-label="地図を縮小" title="地図を縮小">${icon('minus')}</button>
            <button id="follow" type="button" aria-label="列車を追いかける" title="列車を追いかける" aria-pressed="false">${icon('target')}</button>
          </div>
          <div class="map-key"><span></span> ${journey.lines}</div>
          <div class="tunnel-status" hidden>青函トンネルを通過中</div>
        </div>
        <div class="player">
          <button id="toggle" type="button" class="play-button"></button>
          <div class="scrubber">
            <label class="sr-only" for="position">列車の位置</label>
            <div class="endpoints"><span>${journey.stations[0].name}</span><span>${journey.loop ? '東京（一周）' : journey.stations.at(-1)!.name}</span></div>
            <input id="position" type="range" min="0" max="1000" value="0">
          </div>
          <button id="reset" type="button" class="reset-button" aria-label="最初に戻る" title="最初に戻る">${icon('reset')}</button>
        </div>
      </section>
      <aside class="side" aria-label="沿線風景と駅">
        <section class="postcard" aria-labelledby="scene-title">
          <div class="postcard-head">${icon('frame')} <h2>沿線の風景</h2></div>
          <div class="postcard-image" role="img" id="scene-image"></div>
          <div class="postcard-copy">
            <p class="scene-location" id="scene-location"></p>
            <h3 id="scene-title"></h3>
            <p class="scene-description" id="scene-description"></p>
            <p class="art-credit">生成イラスト・仮素材</p>
          </div>
        </section>
        <section class="stops" aria-labelledby="stops-title">
          <h2 id="stops-title">駅から旅する</h2>
          <div class="stop-buttons" id="stops-list"></div>
        </section>
      </aside>
    </div>
    <footer id="credits">
      <p>鑑賞用シミュレーションです。実際の運行状況とは異なります。運行区間・乗車案内は <a href="${journey.operatorUrl}" target="_blank" rel="noopener noreferrer">${journey.operatorName}公式サイト ${icon('arrow')}</a> へ。</p>
      <p>線路・駅：<a href="${sources.sourceUrl}">国土交通省「国土数値情報（鉄道）2024年度版」</a>を加工（<a href="https://creativecommons.org/licenses/by/4.0/deed.ja">CC BY 4.0</a>）。地形・川・街並みは模式イラスト。${journey.theme === 'regional' ? ' 海岸線：<a href="https://www.naturalearthdata.com/about/terms-of-use/">Natural Earth</a>。' : ''}</p>
    </footer>
`
  const map = createMap(screen.querySelector<SVGSVGElement>('#rail-map')!, journey)
  const toggle = screen.querySelector<HTMLButtonElement>('#toggle')!
  const slider = screen.querySelector<HTMLInputElement>('#position')!
  const follow = screen.querySelector<HTMLButtonElement>('#follow')!
  const sceneImage = screen.querySelector<HTMLElement>('#scene-image')!
  sceneImage.dataset.art = journey.id
  const tunnelStatus = screen.querySelector<HTMLElement>('.tunnel-status')!
  const sceneTitle = screen.querySelector<HTMLElement>('#scene-title')!
  const sceneLocation = screen.querySelector<HTMLElement>('#scene-location')!
  const sceneDescription = screen.querySelector<HTMLElement>('#scene-description')!
  const seasonButtons = screen.querySelectorAll<HTMLButtonElement>('button[data-season]')
  const stopsList = screen.querySelector('#stops-list')!
  const scenes = journey.scenes.flatMap((scene) => {
    const station = map.stations.find((stop) => stop.name === scene.station)
    return station ? [{ ...scene, progress: station.progress }] : []
  }).sort((a, b) => a.progress - b.progress)

  let progress = 0
  let playing = false
  let resumePlaying = !motion.matches
  let season: Season = 'summer'
  let animation = 0
  let lastTime: number | undefined
  let currentScene: string | undefined
  let currentStop: string | undefined
  const stopButtons = new Map<string, HTMLButtonElement>()

  function chooseSeason(selected: Season) {
    season = selected
    document.documentElement.dataset.season = season
    for (const button of seasonButtons) button.setAttribute('aria-pressed', String(button.dataset.season === season))
  }

  function draw() {
    const inTunnel = map.move(progress)
    tunnelStatus.hidden = !inTunnel
    const percent = Math.round(progress * 100)
    slider.value = String(Math.round(progress * 1000))

    const gap = (fraction: number) => {
      const distance = Math.abs(fraction - progress)
      return journey.loop ? Math.min(distance, 1 - distance) : distance
    }
    const nearest = map.stations.reduce((best, station) => gap(station.progress) < gap(best.progress) ? station : best)
    if (currentStop !== nearest.name) {
      stopButtons.get(currentStop ?? '')?.removeAttribute('aria-current')
      stopButtons.get(nearest.name)?.setAttribute('aria-current', 'location')
      currentStop = nearest.name
    }
    slider.setAttribute('aria-valuetext', `${nearest.name}付近、${percent}%`)

    const scene = sceneAt(scenes, journey.loop && progress === 1 ? 0 : progress)
    if (scene && scene.station !== currentScene) {
      currentScene = scene.station
      sceneTitle.textContent = scene.title
      sceneDescription.textContent = scene.description
      sceneLocation.textContent = scene.location ?? `${scene.station}周辺のイメージ`
      sceneImage.dataset.quadrant = String(scene.quadrant)
      sceneImage.setAttribute('aria-label', `${scene.title}の仮イラスト`)
      if (!motion.matches) sceneImage.animate([{ opacity: 0.62 }, { opacity: 1 }], { duration: 360 })
    }
  }

  function updateButton() {
    const label = playing ? '一時停止' : (progress >= 1 && !journey.loop ? 'もう一度' : '走る')
    toggle.innerHTML = `${icon(playing ? 'pause' : 'play')}<span>${label}</span>`
  }

  function tick(time: number) {
    if (lastTime !== undefined) progress = advanceJourney(progress, Math.min(time - lastTime, 80) / (journey.seconds * 1000), journey.loop)
    lastTime = time
    draw()
    if (journey.loop || progress < 1) animation = requestAnimationFrame(tick)
    else setPlaying(false)
  }

  function setPlaying(active: boolean) {
    cancelAnimationFrame(animation)
    playing = active
    lastTime = undefined
    updateButton()
    if (playing) animation = requestAnimationFrame(tick)
  }

  function seek(value: number) {
    progress = clamp(value)
    if (progress === 1 && !journey.loop) setPlaying(false)
    else updateButton()
    draw()
  }

  for (const [index, station] of map.stations.entries()) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = station.name
    button.addEventListener('click', () => seek(!journey.loop && index === map.stations.length - 1 ? 1 : station.progress))
    stopButtons.set(station.name, button)
    stopsList.append(button)
  }
  map.selectStation(seek)
  for (const button of seasonButtons) button.addEventListener('click', () => chooseSeason(button.dataset.season as Season))
  toggle.addEventListener('click', () => {
    if (!playing && progress >= 1 && !journey.loop) seek(0)
    setPlaying(!playing)
  })
  slider.addEventListener('input', () => seek(slider.valueAsNumber / 1000))
  screen.querySelector('#reset')!.addEventListener('click', () => seek(0))
  screen.querySelector('#zoom-in')!.addEventListener('click', () => map.zoom(0.3))
  screen.querySelector('#zoom-out')!.addEventListener('click', () => map.zoom(-0.3))
  follow.addEventListener('click', () => {
    const active = follow.getAttribute('aria-pressed') !== 'true'
    follow.setAttribute('aria-pressed', String(active))
    map.follow(active)
  })

  chooseSeason(season)
  draw()
  updateButton()

  return {
    resize: map.resize,
    start() {
      chooseSeason(season)
      if (resumePlaying && !motion.matches && !playing) setPlaying(true)
    },
    stop() {
      resumePlaying = playing
      setPlaying(false)
    },
    reduceMotion() {
      resumePlaying = false
      setPlaying(false)
    },
  }
}
