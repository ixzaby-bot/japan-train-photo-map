import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { advanceJourney, makeTrack } from '../src/rail'
import { journeys, journeySections, railwaySections } from '../src/data/journeys'

const geography = JSON.parse(readFileSync(new URL('../src/data/oigawa-n02.json', import.meta.url), 'utf8'))

test('全国地図のイラストからズームと白い画面を経由して路線へ移動できる', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('./')
  await expect(page.getByRole('heading', { name: '日本の鉄道旅' })).toBeVisible()
  const preview = page.locator('.featured-journey')
  await expect(preview.locator('.postcard-image')).toHaveCSS('background-image', /oigawa-postcards/)
  await page.screenshot({ path: test.info().outputPath('overview.png'), fullPage: true })
  await preview.click()
  await expect.poll(() => page.locator('.overview-map').evaluate((map) => getComputedStyle(map).transform)).toMatch(/^matrix/)
  await expect.poll(() => page.locator('.route-whiteout').evaluate((cover) => Number(getComputedStyle(cover).opacity))).toBeGreaterThan(0.1)
  const title = page.getByRole('heading', { name: '大井川本線', exact: true })
  await expect(title).toBeFocused()
  await expect(page).toHaveURL(/\?route=oigawa$/)
  await page.goBack()
  await expect(preview).toBeVisible()
  await page.goForward()
  await expect(title).toBeVisible()
  await page.getByRole('link', { name: '全国地図に戻る' }).click()
  await expect(preview).toBeFocused()
})

test('線路と20駅の並びが連続している', () => {
  expect(geography.stations).toHaveLength(20)
  expect(geography.coordinates).toHaveLength(860)
  expect(geography.stations[0].name).toBe('金谷')
  expect(geography.stations.at(-1)?.name).toBe('千頭')
  const point = ([lon, lat]: number[]) => ({ x: lon * 0.82, y: lat })
  const points = geography.coordinates.map(point)
  const track = makeTrack(points)
  let previous = -1
  for (const station of geography.stations) {
    const { progress, error } = track.nearest(point(station.coordinate))
    expect(progress).toBeGreaterThan(previous)
    expect(error).toBeLessThan(0.00003)
    previous = progress
  }
  expect(track.at(0)).toEqual(points[0])
  expect(track.at(track.length).x).toBeCloseTo(points.at(-1)!.x, 8)
  expect(track.at(track.length).y).toBeCloseTo(points.at(-1)!.y, 8)
})

test('PCで自動走行し、一時停止、再開、駅移動、終着・再出発ができる', async ({ page }) => {
  const failures: string[] = []
  page.on('pageerror', (error) => failures.push(error.message))
  page.on('response', (response) => { if (!response.ok()) failures.push(response.url()) })
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('./?route=oigawa')
  const pause = page.getByRole('button', { name: '一時停止' })
  const slider = page.getByRole('slider')
  const train = page.locator('#map-train')
  const position = await train.getAttribute('transform')
  await expect.poll(() => train.getAttribute('transform')).not.toBe(position)
  await pause.click()
  const stopped = await slider.inputValue()
  await page.waitForTimeout(200)
  expect(await slider.inputValue()).toBe(stopped)
  await page.getByRole('button', { name: '走る' }).click()
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(Number(stopped))
  await pause.click()
  await page.getByRole('button', { name: '家山', exact: true }).click()
  await expect(page.getByRole('heading', { name: '川のきらめき' })).toBeVisible()
  const previous = await train.getAttribute('transform')
  await slider.press('End')
  await expect(page.getByRole('heading', { name: '奥大井の山並み' })).toBeVisible()
  await expect(train).not.toHaveAttribute('transform', previous!)
  await page.getByRole('button', { name: 'もう一度' }).click()
  await expect(page.getByRole('heading', { name: '茶畑を抜けて' })).toBeVisible()
  await pause.click()
  await page.getByRole('button', { name: '最初に戻る' }).click()
  await expect(slider).toHaveValue('0')
  await expect(page.locator('.station')).toHaveCount(20)
  const stops = page.getByRole('region', { name: '駅から旅する' })
  await expect(stops.getByRole('button')).toHaveText(geography.stations.map((station: { name: string }) => station.name))
  const daikancho = stops.getByRole('button', { name: '代官町', exact: true })
  await daikancho.click()
  await expect(daikancho).toHaveAttribute('aria-current', 'location')
  await expect(page.getByRole('heading', { name: '茶畑を抜けて' })).toBeVisible()
  await page.getByRole('button', { name: '最初に戻る' }).click()
  await page.screenshot({ path: test.info().outputPath('desktop.png'), fullPage: true, animations: 'disabled' })
  expect(failures).toEqual([])
})

test.describe('スマートフォン', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })

  test('タッチで季節、ズーム、追従を操作できる', async ({ page }) => {
    await page.goto('./')
    await expect(page.getByRole('heading', { name: '日本の鉄道旅' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
    await page.screenshot({ path: test.info().outputPath('overview-mobile.png'), fullPage: true })
    await page.locator('.featured-journey').tap()
    await expect(page.locator('.route-whiteout')).toHaveCSS('opacity', '0')
    await expect(page.getByRole('button', { name: '走る' })).toBeVisible()
    await expect(page.getByRole('slider')).toHaveValue('0')
    await page.getByRole('button', { name: '秋', exact: true }).tap()
    await expect(page.locator('html')).toHaveAttribute('data-season', 'autumn')
    await page.getByRole('button', { name: '地図を拡大' }).tap()
    const camera = page.locator('#rail-map > g')
    await expect(camera).toHaveAttribute('transform', /scale\(1\.3\)/)
    const follow = page.getByRole('button', { name: '列車を追いかける' })
    await follow.tap()
    await expect(follow).toHaveAttribute('aria-pressed', 'true')
    const initial = await camera.getAttribute('transform')
    await page.getByRole('button', { name: '家山', exact: true }).tap()
    await expect(camera).not.toHaveAttribute('transform', initial!)
    await follow.tap()
    await expect(camera).toHaveAttribute('transform', /scale\(1\)/)
    await expect(page.getByRole('heading', { name: '川のきらめき' })).toBeVisible()
    await expect(page.getByText('生成イラスト・仮素材')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
    await page.screenshot({ path: test.info().outputPath('mobile.png'), fullPage: true, animations: 'disabled' })
  })

  test('小さい画面でも地図から4列車を選べる', async ({ page }) => {
    await page.goto('./')
    for (const [name, id] of [['大井川本線', 'oigawa'], ['はやぶさ', 'hayabusa'], ['こまち', 'komachi'], ['山手線', 'yamanote']]) {
      await page.getByRole('link', { name: `地図から${name}へ`, exact: true }).tap()
      await expect(page.locator('#map-train')).toHaveAttribute('data-vehicle', id)
      await expect(page.getByRole('button', { name: '走る' })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
      await page.getByRole('link', { name: '全国地図に戻る' }).tap()
    }
  })
})

test('タブレット幅で地図と風景が表示され、公式案内と出典にアクセスできる', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await page.goto('./?route=oigawa')
  await expect(page.getByRole('heading', { name: '大井川本線', exact: true })).toBeVisible()
  await expect(page.getByRole('img', { name: /仮イラスト/ })).toBeVisible()
  await expect(page.getByRole('link', { name: '大井川鐵道公式サイト' })).toHaveAttribute('href', 'https://daitetsu.jp/ft_main')
  await expect(page.getByRole('link', { name: 'CC BY 4.0' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(768)
})

test('4列車を紹介カードで切り替え、共用区間がある列車を地図から直接選べる', async ({ page }) => {
  await page.clock.install()
  await page.goto('./')
  const card = page.locator('.featured-journey')
  const highlighted = page.locator('.overview-choice.highlighted')
  await expect(card).toHaveAttribute('data-route', 'oigawa')
  await page.clock.runFor(5600)
  await expect(card).toHaveAttribute('data-route', 'hayabusa')
  await expect(highlighted).toHaveAttribute('data-route', 'hayabusa')
  await page.getByRole('button', { name: '次の列車' }).click()
  await expect(card).toHaveAttribute('data-route', 'komachi')
  await expect(highlighted).toHaveAttribute('data-route', 'komachi')
  await page.getByRole('button', { name: '次の列車' }).click()
  await expect(card).toHaveAttribute('data-route', 'yamanote')
  await page.getByRole('button', { name: '前の列車' }).click()
  await expect(card).toHaveAttribute('data-route', 'komachi')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [name, id] of [['はやぶさ', 'hayabusa'], ['こまち', 'komachi'], ['山手線', 'yamanote']]) {
    await page.getByRole('link', { name: `地図から${name}へ`, exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`route=${id}$`))
    await expect(page.locator('#map-train')).toHaveAttribute('data-vehicle', id)
    await expect(page.locator('#scene-image')).toHaveCSS('background-image', new RegExp(`${id}-postcards`))
    await page.getByRole('link', { name: '全国地図に戻る' }).click()
  }
})

test('新幹線の共用区間・分岐先と山手線の閉路が地理データで成立する', () => {
  const hayabusa = journeys.find((route) => route.id === 'hayabusa')!
  const komachi = journeys.find((route) => route.id === 'komachi')!
  const yamanote = journeys.find((route) => route.id === 'yamanote')!
  const shared = railwaySections[journeySections.hayabusa[0]].coordinates
  expect(journeySections.hayabusa[0]).toBe(journeySections.komachi[0])
  expect(hayabusa.coordinates.slice(0, shared.length)).toEqual(shared)
  expect(komachi.coordinates.slice(0, shared.length)).toEqual(shared)
  expect(hayabusa.coordinates.slice(shared.length, shared.length + 25))
    .not.toEqual(komachi.coordinates.slice(shared.length, shared.length + 25))
  expect(hayabusa.stations.at(-1)?.name).toBe('新函館北斗')
  expect(komachi.stations.at(-1)?.name).toBe('秋田')
  expect(yamanote.coordinates.at(-1)).toEqual(yamanote.coordinates[0])
  expect(new Set(yamanote.stations.map(({ name }) => name)).size).toBe(30)
  for (const route of [hayabusa, komachi, yamanote]) {
    const track = makeTrack(route.coordinates.map(([x, y]) => ({ x, y })))
    const progress = route.stations.map(({ coordinate: [x, y] }) => track.nearest({ x, y }).progress)
    expect(progress).toEqual([...progress].sort((a, b) => a - b))
  }
  expect(advanceJourney(0.99, 0.02, true)).toBeCloseTo(0.01)
  expect(advanceJourney(0.99, 0.02)).toBe(1)
})

test('はやぶさの青函トンネル、こまちの秋田方面の風景、山手線の連続走行', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./?route=hayabusa')
  const slider = page.getByRole('slider')
  await page.getByRole('button', { name: '木古内', exact: true }).click()
  await expect(page.getByRole('heading', { name: '北海道の大地' })).toBeVisible()
  const hayabusa = journeys.find((route) => route.id === 'hayabusa')!
  const length = (coordinate: readonly number[]) => ({ x: coordinate[0] * .78, y: coordinate[1] })
  const track = makeTrack(hayabusa.coordinates.map(length))
  const middle = hayabusa.tunnel!.reduce((sum, coordinate) => sum + track.nearest(length(coordinate)).progress, 0) / 2
  await slider.fill(String(Math.round(middle * 1000)))
  await expect(page.getByText('青函トンネルを通過中')).toBeVisible()
  await expect(page.locator('#map-train')).toHaveClass(/in-tunnel/)
  await page.getByRole('button', { name: '列車を追いかける' }).click()
  await expect(page.locator('#rail-map > g')).toHaveAttribute('transform', /scale\(2\.65\)/)
  await page.goto('./?route=komachi')
  await page.getByRole('button', { name: '角館', exact: true }).click()
  await expect(page.getByRole('heading', { name: '秋田の里を走る' })).toBeVisible()
  await page.goto('./?route=yamanote')
  await expect(page.getByRole('region', { name: '駅から旅する' }).getByRole('button')).toHaveCount(30)
  await slider.fill('999')
  await page.getByRole('button', { name: '走る' }).click()
  await expect.poll(async () => Number(await slider.inputValue())).toBeLessThan(50)
  await expect(page.getByRole('button', { name: '一時停止' })).toBeVisible()
  await expect(page.getByRole('heading', { name: '黄緑の電車で出発' })).toBeVisible()
})

test('α版表示、4種類の画像読み込み、路線URLの再読み込み', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await expect(page.getByText('α版・開発中')).toHaveAttribute('title', 'v0.1.0-alpha')
  for (const route of journeys) {
    await page.goto(`./?route=${route.id}`)
    await page.reload()
    await expect(page.getByRole('heading', { name: route.name, exact: true })).toBeVisible()
    await expect(page.getByText('生成イラスト・仮素材')).toBeVisible()
    await expect(page.getByText(/実際の運行状況とは異なります/)).toBeVisible()
    await expect(page.locator('.station')).toHaveCount(route.stations.length)
    const source = await page.locator('#scene-image').evaluate((element) =>
      getComputedStyle(element).backgroundImage.match(/^url\("(.*)"\)$/)?.[1],
    )
    expect(source).toContain(`/${route.id}-postcards.jpg`)
    const image = await page.request.get(source!)
    expect(image.ok()).toBeTruthy()
    expect(image.headers()['content-type']).toContain('image/jpeg')
  }
})
