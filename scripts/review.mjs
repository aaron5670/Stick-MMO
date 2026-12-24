import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { earnPoint } from '../tests/crown.mjs'
import { desktopFire } from '../tests/desktop-fire.mjs'
import { requireTap } from '../tests/mobile-audio.mjs'
import { fleeSquare } from '../tests/pursuit.mjs'
import { play } from '../tests/start-screen.mjs'
import { sticks } from '../tests/sticks.mjs'

const fourSeconds = /(?:^|\D)4s$/iu
const multiplayerRoulette = process.env.REVIEW_ROULETTE === 'multiplayer'
const multiplayerBlackjack = process.env.REVIEW_BLACKJACK === 'multiplayer'
const reviewCasino =
  process.env.REVIEW_FORTUNE ||
  process.env.REVIEW_ROULETTE ||
  process.env.REVIEW_BLACKJACK ||
  process.env.REVIEW_CASINO ||
  process.env.REVIEW_SLOTS

function resolveBase(ref = 'main') {
  const result = spawnSync('git', ['rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`], {
    encoding: 'utf8',
  })
  if (result.status !== 0 || process.argv.length > 3) {
    throw new Error(`Expected one local commit (received: ${ref}). Usage: npm run review -- <trusted-ref>`)
  }
  return result.stdout.trim()
}

function extractBase(hash, dir) {
  const base = `${dir}/base`
  mkdirSync(base)
  execFileSync('git', ['archive', '--format=tar', `--output=${dir}/base.tar`, hash])
  execFileSync('tar', ['-xf', `${dir}/base.tar`, '-C', base])
  if (!readFileSync(`${base}/package-lock.json`).equals(readFileSync('package-lock.json'))) {
    throw new Error('Review requires the same package-lock.json in both versions to reuse node_modules.')
  }
  const { packages } = JSON.parse(readFileSync('package-lock.json', 'utf8'))
  const locked = packages['']
  for (const root of [base, '.']) {
    const manifest = JSON.parse(readFileSync(`${root}/package.json`, 'utf8'))
    for (const key of ['dependencies', 'devDependencies']) {
      assert.deepEqual(
        manifest[key],
        locked[key],
        `${root}/package.json ${key} differ from package-lock.json`
      )
    }
  }
  for (const name of Object.keys({ ...locked.dependencies, ...locked.devDependencies })) {
    const dirName = `node_modules/${name}`
    const file = `${dirName}/package.json`
    const installed = existsSync(file) && JSON.parse(readFileSync(file, 'utf8')).version
    if (installed !== packages[dirName]?.version) {
      throw new Error(`Installed ${name} differs from package-lock.json. Run npm ci before recording.`)
    }
  }
  symlinkSync(resolve('node_modules'), `${base}/node_modules`, 'junction')
  return base
}

// Seed the standalone recording only. The first real kill still triggers the full sequence.
function reviewFixture(dir) {
  const root = `${dir}/round`
  mkdirSync(root)
  for (const name of ['src', 'server', 'index.html', 'scripts', 'package.json', 'tsconfig.json']) {
    cpSync(name, `${root}/${name}`, { recursive: true })
  }
  symlinkSync(resolve('node_modules'), `${root}/node_modules`, 'junction')
  if (process.env.REVIEW_MAP) {
    return root
  }
  if (reviewCasino) {
    if (process.env.REVIEW_BLACKJACK && !multiplayerBlackjack) {
      // Player gets 5+6, doubles into 21 against 17, then busts on 14. Temporary recording only.
      const table = resolve(root, 'src/features/blackjack/index.ts')
      writeFileSync(
        table,
        readFileSync(table, 'utf8').replace(
          'const solo = createBlackjack()',
          'let deals = 0; const solo = createBlackjack(() => deals++ ? [10, 8, 7, 9, 5] : [9, 6, 5, 22, 4])'
        )
      )
    }
    // Observe actual movement in the temporary build without timing keypresses to a particular FPS.
    const street = resolve(root, 'src/features/world-map/index.ts')
    writeFileSync(
      street,
      readFileSync(street, 'utf8').replace(
        'updateLocation()',
        '$&\n    ui.hud.dataset.y = String(travel.feet[1])'
      )
    )
    return root
  }
  const file = `${root}/src/features/pedestrians/index.ts`
  const source = readFileSync(file, 'utf8')
  const line = 'const round = createRound()'
  assert.ok(source.includes(line))
  writeFileSync(file, source.replace(line, `${line}\n  for(let i=0;i<19;i+=1)round.kill(0,0)`))
  return root
}

function build(cwd) {
  const expanded = existsSync(resolve(cwd, 'src/core/city/districts.ts'))
  if (process.env.REVIEW_MAP) {
    // Give only the temporary recordings access to the street controller.
    assert.notEqual(cwd, '.')
    const street = resolve(cwd, 'src/features/world-map/index.ts')
    writeFileSync(
      street,
      readFileSync(street, 'utf8').replace(
        'const travel = createTravel()',
        '$&\n Object.assign(window,{reviewTravel:travel})'
      )
    )
  }
  if (reviewCasino) {
    assert.notEqual(cwd, '.')
    if (
      process.env.REVIEW_FORTUNE ||
      cwd.endsWith('/round') ||
      process.env.REVIEW_BLACKJACK === 'balcony' ||
      multiplayerRoulette
    ) {
      const casino = resolve(cwd, 'src/features/casino/index.ts')
      writeFileSync(
        casino,
        readFileSync(casino, 'utf8').replace(
          'move(axis, dt)',
          'move(axis, dt)\n panel.dataset.feet = JSON.stringify(feet)'
        )
      )
    }
    if (process.env.REVIEW_FORTUNE && existsSync(resolve(cwd, 'src/features/fortune/index.ts'))) {
      // Only the recording copy gets a fixed Booty Call spin.
      const show = resolve(cwd, 'src/features/fortune/index.ts')
      writeFileSync(
        show,
        readFileSync(show, 'utf8').replace(
          'const local = createFortune()',
          `let roll = 0
           const local = createFortune(() => {
             roll += 1
             return roll <= 9 ? 17 / 54 : ((roll * 7 + 1) % 10) / 10
           })`
        )
      )
    }
    if (multiplayerRoulette) {
      // Only the recording has a scripted opponent and a known winning pocket.
      const table = resolve(cwd, 'src/features/roulette/index.ts')
      const script = readFileSync(table, 'utf8')
        .replace('const local = createWheel()', 'const local = createWheel(() => 17)')
        .replace(
          'local.command(0, action, time)',
          `$&
          if (action === 'join') local.command(2, 'join', time)
          if (typeof action === 'object' && (!('ready' in action) || action.ready)) {
            scene.time.delayedCall(2200, () => local.command(2, {round:1,ticket:[[42,10]]}, time))
          }`
        )
      writeFileSync(table, script)
    }
    if (multiplayerBlackjack) {
      // Both temporary builds seat a slow bettor who lets the clock expire on 17.
      const table = resolve(cwd, 'src/features/blackjack/index.ts')
      const script = readFileSync(table, 'utf8')
        .replace('const solo = createBlackjack()', 'const solo = createBlackjack(() => [10,19,5,6,22,4,9])')
        .replace(
          'solo.command(0, feet, decision, time * 1000)',
          `$&
          const peer = (action: Play) => solo.command(1, feet, {...decision, play: action}, time * 1000)
          if (play === 'join') peer('join')
          if (typeof play === 'number') scene.time.delayedCall(2800, () => peer(10))`
        )
      writeFileSync(table, script)
    }
    const source = resolve(cwd, 'src/core/city/rift-city.ts')
    writeFileSync(
      source,
      readFileSync(source, 'utf8').replace(
        'spawn = ground(600, 556)',
        expanded ? 'spawn = ground(2018, 1266)' : 'spawn = ground(317, 966)'
      )
    )
  }
  const file = resolve(cwd, 'dist/stick-mmo.html')
  rmSync(file, { force: true })
  execFileSync('npm', ['run', 'build'], { cwd, stdio: 'inherit' })
  assert.ok(statSync(file).size, `Missing standalone build: ${file}`)
  return pathToFileURL(file).href
}

const reviewCrown = process.env.REVIEW_CROWN || process.env.REVIEW_ARROW

async function reviewRound(page) {
  await page.locator('#game canvas').waitFor()
  await page.getByText('Offline', { exact: true }).waitFor()
  await earnPoint(page)
  if (page.url().includes('/round/dist/')) {
    await page.locator('.blast').waitFor({ timeout: 18_000 })
    await page.locator('.finale').waitFor({ state: 'detached', timeout: 18_000 })
  }
  await page.waitForTimeout(1400)
}

async function reviewCritical(page) {
  const { width, height } = page.viewportSize()
  const zoom = Math.max(width / 512, height / 366)
  const fire = (x, y) => (width < 500 ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
  // Seed the roll only in this offline replay. The purple patrol pauses east of the fountain.
  await page.evaluate(() => {
    Math.random = () => 0.05
  })
  await page.waitForTimeout(1850)
  await fire(width / 2 + 42 * zoom, height / 2 - 35 * zoom)
  await page.waitForTimeout(1250)
  await fire(width / 2 + 42 * zoom, height / 2 - 21 * zoom)
  await page.waitForTimeout(1700)
}

async function checkCasinoView(page, entry) {
  const view = await page.locator('.casino canvas').evaluate((canvas) => {
    const { width, height } = canvas
    const zoom = Math.max(1.95, width / 512, height / 366)
    // Sample the blue fill across the head, excluding the dark outline.
    const radius = Math.round(10 * zoom)
    const row = canvas
      .getContext('2d')
      .getImageData(width / 2 - radius, height / 2 - radius, radius * 2, 1).data
    let blue = 0
    for (let i = 0; i < row.length; i += 4) {
      if (row[i] === 6 && row[i + 1] === 141 && row[i + 2] === 255) {
        blue += 1
      }
    }
    return { blue, expected: 13.9 * zoom, feet: JSON.parse(canvas.parentElement.dataset.feet) }
  })
  if (entry) {
    assert.deepEqual(view.feet, [830, 840])
  }
  assert.ok(Math.abs(view.blue - view.expected) < 3, JSON.stringify(view))
}

async function reviewSlots(page, walk) {
  const mobile = page.viewportSize().width < 500
  const shot = async (name, delay) => {
    await page.waitForTimeout(delay)
    await page.screenshot({ path: `tmp/screens/slots-${mobile ? 'mobile' : 'desktop'}-${name}.png` })
  }
  await page.evaluate(() => {
    const draw = crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues = (values) =>
      values instanceof Uint8Array && values.length === 3 ? values.fill(0) : draw(values)
  })
  await walk('d', 0, 1186)
  await walk('w', 1, 760)
  await shot('approach', 570)
  if (mobile) {
    await page.touchscreen.tap(195, 236)
  } else {
    await page.keyboard.press('e')
  }
  await page.locator('.casino.seated').waitFor({ timeout: 3000 })
  await shot('idle', 960)
  const press = (key, x) => (mobile ? page.touchscreen.tap(x, 715) : page.keyboard.press(key))
  await press('b', 93)
  await page.waitForTimeout(540)
  await press('Space', 195)
  await shot('spin', 740)
  await shot('jackpot', 1770)
  await shot('paid', 3400)
  const wallet = await page.evaluate(() => JSON.parse(localStorage.getItem('rift.slots.v1')))
  assert.equal(wallet.balance, 598)
  await press('Escape', 297)
  await shot('cash', 720)
  await page.locator('.casino.seated').waitFor({ state: 'detached', timeout: 3500 })
  await walk('s', 1, 837)
  await walk('a', 0, 997)
  await shot('exit', 510)
  await checkCasinoView(page, false)
}

async function casinoWalk(page, key, axis, goal) {
  await page.keyboard.down(key)
  await page.waitForFunction(
    ([index, target, sign]) => {
      const feet = document.querySelector('.casino')?.dataset.feet
      return feet && (JSON.parse(feet)[index] - target) * sign >= 0
    },
    [axis, goal, 'wa'.includes(key) ? -1 : 1],
    { timeout: 5500 }
  )
  await page.keyboard.up(key)
}

async function tourCasino(page) {
  const west = page.viewportSize().width > 500
  const walk = (key, axis, goal) => casinoWalk(page, key, axis, goal)
  if (process.env.REVIEW_SLOTS) {
    return reviewSlots(page, walk)
  }
  await page.waitForTimeout(2750)
  await checkCasinoView(page, true)
  // Approach from below the stools and cross the gap above the caution sign.
  await walk('d', 0, 1180)
  await walk('w', 1, 773)
  await walk('a', 0, 833)
  const out = west ? 'a' : 'd'
  const back = west ? 'd' : 'a'
  await walk(out, 0, west ? 650 : 1000)
  // Walk behind the raised artwork before taking the stairs.
  await walk('w', 1, 530)
  await walk(out, 0, west ? 320 : 1150)
  await page.waitForTimeout(500)
  await walk('w', 1, 380)
  await walk(out, 0, west ? 190 : 1480)
  await walk('w', 1, 82)
  await checkCasinoView(page, false)
  await walk(back, 0, west ? 822 : 850)
  await walk('w', 1, -143)
  await walk(out, 0, west ? 698 : 980)
  await checkCasinoView(page, false)
  await page.waitForTimeout(700)
  await walk(back, 0, west ? 822 : 850)
  await walk('s', 1, 67)
  await walk(out, 0, west ? 190 : 1480)
  await walk('s', 1, 368)
  await checkCasinoView(page, false)
}

async function enterCasino(page) {
  const mobile = page.viewportSize().width < 500
  const session = mobile && (await page.context().newCDPSession(page))
  if (session) {
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 90, y: 686 }] })
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 90, y: 630 }] })
  } else {
    await page.keyboard.down('w')
  }
  await page.getByRole('button', { name: 'Skip' }).waitFor({ timeout: 3000 })
  if (session) {
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await session.detach()
  } else {
    await page.keyboard.up('w')
  }
}

async function reviewDoors(page) {
  const device = page.viewportSize().width < 500 ? 'mobile' : 'desktop'
  const shot = (state) => page.screenshot({ path: `tmp/screens/casino-door-${device}-${state}.png` })
  assert.equal(await page.getByRole('button', { name: 'Enter casino' }).count(), 0)
  const door = await page.locator('.city').evaluate((el) => Number(el.dataset.y))
  await page.keyboard.down('s')
  await page.waitForFunction((y) => Number(document.querySelector('.city').dataset.y) >= y + 49, door)
  await page.keyboard.up('s')
  await page.waitForTimeout(600)
  await shot('closed')
  await page.keyboard.down('w')
  await page.waitForFunction((y) => Number(document.querySelector('.city').dataset.y) <= y + 10, door)
  await page.keyboard.up('w')
  await page.waitForTimeout(650)
  assert.equal(await page.locator('.casino').count(), 0, 'Standing at the doors must keep the street active')
  await shot('open')
  await enterCasino(page)
}

async function reviewCasinoStick(page) {
  const before = page.url().includes('/base/dist/')
  const street = await page.locator('.city .move').boundingBox()
  const enter = page.getByRole('button', { name: 'Enter casino' })
  if (await enter.isVisible()) {
    await enter.click()
  } else {
    await enterCasino(page)
  }
  const stick = page.locator('.casino .stick.move')
  await page.getByRole('button', { name: 'Skip' }).click()
  await page.getByRole('button', { name: 'Exit casino' }).waitFor()
  await page.waitForTimeout(600)
  if (before || !street) {
    assert.equal(await stick.isVisible(), false)
    await page.keyboard.down('d')
    await page.waitForTimeout(650)
    await page.keyboard.up('d')
    return
  }
  assert.deepEqual(await stick.boundingBox(), street)
  assert.equal(await page.locator('.casino .aim').count(), 0)
  const session = await page.context().newCDPSession(page)
  const x = street.x + street.width / 2
  const y = street.y + street.height / 2
  await page.screenshot({ path: 'tmp/screens/casino-stick.png' })
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 50, y }] })
  await page.waitForFunction(
    () => JSON.parse(document.querySelector('.casino').dataset.feet)[0] > 920,
    null,
    { timeout: 3000 }
  )
  await page.screenshot({ path: 'tmp/screens/casino-stick-active.png' })
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await session.detach()
  await page.locator('.casino .move:not(.active)').waitFor()
  const floor = page.locator('.casino')
  const stopped = await floor.getAttribute('data-feet')
  await page.waitForTimeout(300)
  assert.equal(await floor.getAttribute('data-feet'), stopped)
  await page.setViewportSize({ width: 852, height: 393 })
  await page.waitForTimeout(350)
  await page.screenshot({ path: 'tmp/screens/casino-stick-landscape.png' })
}

async function reviewRoulette(page) {
  const mobile = page.viewportSize().width < 500
  const shot = async (name) => {
    await page.waitForTimeout(500)
    await page.screenshot({ path: `tmp/screens/roulette-${mobile ? 'mobile' : 'desktop'}-${name}.png` })
  }
  await enterCasino(page)
  await page.getByRole('button', { name: 'Skip' }).click()
  await page.getByRole('button', { name: 'Exit casino' }).waitFor()
  await page.keyboard.down('a')
  const before = page.url().includes('/base/dist/')
  if (before && !multiplayerRoulette) {
    await page.waitForTimeout(950)
  } else {
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('.casino').dataset.feet)[0] <= 603,
      null,
      { timeout: 3500 }
    )
  }
  await page.keyboard.up('a')
  await page.keyboard.down('w')
  if (before && !multiplayerRoulette) {
    await page.waitForTimeout(520)
  } else {
    await page.locator('.wheel-prompt').waitFor({ timeout: 3500 })
  }
  await page.keyboard.up('w')
  if (before && !multiplayerRoulette) {
    await page.waitForTimeout(800)
    return
  }
  await page.locator('.wheel-prompt').waitFor({ timeout: 3500 })
  await shot('floor')
  if (mobile) {
    await page.locator('.wheel-prompt').tap()
  } else {
    await page.keyboard.press('e')
  }
  const press = (name) => {
    const b = page.locator('.roulette').getByRole('button', { name, exact: true })
    return mobile ? b.tap() : b.click()
  }
  await press('Red')
  await press('17')
  await press('Undo')
  await press('1st 12')
  if (!before) {
    await press('Split 16 + 17')
    await press('Corner 17 + 18 + 20 + 21')
  }
  await shot('bets')
  if (before) {
    await press('Lock · 10')
  } else {
    await press(multiplayerRoulette ? 'Ready · 20' : 'Spin · 20')
  }
  if (multiplayerRoulette) {
    await shot('waiting')
  }
  await page.locator('.rw-call').filter({ hasText: 'No more bets' }).waitFor({ timeout: 5000 })
  await shot('spin')
  await page.locator('.rw-grid .winner').first().waitFor({ timeout: 9000 })
  await shot('result')
  if (multiplayerRoulette) {
    assert.equal(await page.locator('.roulette strong').textContent(), before ? '◉ 90' : '◉ 215')
  }
  await press('Leave table')
  await page.locator('.wheel-prompt').waitFor()
}

async function reviewBalcony(page, shot, mobile) {
  const walk = (key, axis, goal) => casinoWalk(page, key, axis, goal)
  await walk('d', 0, 1000)
  await walk('w', 1, 380)
  await walk('d', 0, 1476)
  await walk('w', 1, 76)
  const before = page.url().includes('/base/dist/')
  const press = async (name) => {
    const button = page.getByRole('button', { name, exact: true })
    if (mobile) {
      await button.tap()
    } else {
      await button.click()
    }
  }
  async function visit(name, x, bet, action, balance) {
    await walk('a', 0, x)
    const slug = name.toLowerCase().replaceAll(' ', '-')
    if (before) {
      await page.waitForTimeout(900)
      return
    }
    const prompt = page.locator('.bj-prompt')
    await prompt.filter({ hasText: name }).waitFor({ timeout: 3000 })
    await shot(`${slug}-floor`, 580)
    if (mobile) {
      await prompt.tap()
    } else {
      await page.keyboard.press('e')
    }
    await page.getByRole('dialog', { name: `${name} Blackjack`, exact: true }).waitFor({ timeout: 3000 })
    await shot(`${slug}-bets`, 650)
    await press(`Bet ${bet}`)
    await press(`Deal · ${bet}`)
    await page.getByRole('button', { name: action, exact: true }).waitFor({ timeout: 3000 })
    await shot(`${slug}-play`, 550)
    await press(action)
    await page.locator('.blackjack[data-phase="result"]').waitFor({ timeout: 3000 })
    assert.equal(await page.locator('.blackjack strong').textContent(), String(balance))
    await shot(`${slug}-result`, 1150)
    await press('Leave table')
    await prompt.waitFor({ timeout: 3000 })
  }
  await visit('Extreme High Roller', 1285, 5000, 'Double', 20_000)
  await visit('High Roller', 1125, 500, 'Hit', 500)
}

async function reviewBlackjack(page) {
  const mobile = page.viewportSize().width < 500
  const shot = async (name, delay) => {
    await page.waitForTimeout(delay)
    await page.screenshot({ path: `tmp/screens/blackjack-${mobile ? 'mobile' : 'desktop'}-${name}.png` })
  }
  await enterCasino(page)
  await page.getByRole('button', { name: 'Skip' }).click()
  await page.getByRole('button', { name: 'Exit casino' }).waitFor()
  if (process.env.REVIEW_BLACKJACK === 'balcony') {
    return reviewBalcony(page, shot, mobile)
  }
  await page.keyboard.down('a')
  await page.waitForTimeout(1020)
  await page.keyboard.up('a')
  if (!multiplayerBlackjack && page.url().includes('/base/dist/')) {
    await page.waitForTimeout(1200)
    return
  }
  const prompt = page.locator('.bj-prompt')
  await prompt.waitFor({ timeout: 3000 })
  await shot('approach', 420)
  if (mobile) {
    await prompt.tap()
  } else {
    await page.keyboard.press('e')
  }
  const button = (name) => page.getByRole('button', { name, exact: true })
  const press = (name) => (mobile ? button(name).tap() : button(name).click())
  await button('Leave table').waitFor({ timeout: 3000 })
  await shot('bets', 650)
  await press('Bet 20')
  await press('Deal · 20')
  if (multiplayerBlackjack) {
    await shot('waiting', 750)
    await page.locator('.blackjack[data-phase="play"]').waitFor({ timeout: 9000 })
    await shot('other', 650)
    await page.locator('.blackjack small').filter({ hasText: fourSeconds }).waitFor({ timeout: 25_000 })
    await shot('warning', 150)
  } else {
    await shot('deal', 480)
  }
  await button('Double').waitFor({ timeout: 8000 })
  await shot('play', 500)
  await press('Double')
  await page.locator('.blackjack[data-phase="result"]').waitFor({ timeout: 3000 })
  await shot('result', 950)
  assert.equal(await page.locator('.blackjack strong').textContent(), '140')
  if (multiplayerBlackjack) {
    await press('Leave table')
    return
  }
  await press('Deal · 20')
  await press('Hit')
  await page.locator('.blackjack[data-phase="result"]').waitFor({ timeout: 3000 })
  await shot('strip', 450)
  await shot('bust', 1350)
  assert.equal(await page.locator('.blackjack strong').textContent(), '120')
  await press('Leave table')
  await prompt.waitFor({ timeout: 3000 })
  await shot('exit', 440)
}

async function reviewFortune(page) {
  const mobile = page.viewportSize().width < 500
  const shot = async (name, delay = 450) => {
    await page.waitForTimeout(delay)
    const prefix = page.url().includes('/base/dist/') ? 'before-' : ''
    await page.screenshot({
      path: `tmp/screens/fortune-${prefix}${mobile ? 'mobile' : 'desktop'}-${name}.png`,
    })
  }
  await enterCasino(page)
  await page.getByRole('button', { name: 'Skip' }).click()
  await page.getByRole('button', { name: 'Exit casino' }).waitFor()
  await casinoWalk(page, 'd', 0, 1010)
  await casinoWalk(page, 'w', 1, 395)
  const prompt = page.locator('.fortune-prompt')
  if (page.url().includes('/base/dist/') && !(await prompt.count())) {
    await page.waitForTimeout(1100)
    return
  }
  await prompt.waitFor({ timeout: 3000 })
  await shot('floor')
  if (mobile) {
    await prompt.tap()
  } else {
    await page.keyboard.press('e')
  }
  const press = (name) => {
    const button = page.getByRole('button', { name, exact: true })
    return mobile ? button.tap() : button.click()
  }
  const phase = (name) => page.locator(`.fortune[data-phase="${name}"]`).waitFor({ timeout: 6000 })
  await phase('betting')
  await shot('lobby', 750)
  await press('1')
  await press('Booty Call')
  await shot('bets')
  await press('Spin')
  await shot('spin', 950)
  await phase('pick')
  await shot('pick')
  await press('Booty 7')
  await phase('bonus')
  await shot('reveal', 750)
  await phase('result')
  assert.equal(await page.locator('.ff-seats strong').first().textContent(), '+55')
  await shot('win', 850)
  await press('Leave show')
  await prompt.waitFor({ timeout: 3000 })
}

async function reviewFloor(page) {
  await page.waitForTimeout(800)
  if (process.env.REVIEW_FORTUNE) {
    return reviewFortune(page)
  }
  if (process.env.REVIEW_ROULETTE) {
    return reviewRoulette(page)
  }
  if (process.env.REVIEW_BLACKJACK) {
    return reviewBlackjack(page)
  }
  if (process.env.REVIEW_STICKS) {
    return reviewCasinoStick(page)
  }
  if (page.url().includes('/base/dist/')) {
    return
  }
  await reviewDoors(page)
  if (process.env.REVIEW_SLOTS) {
    await page.getByRole('button', { name: 'Skip' }).click()
  }
  await page.getByRole('button', { name: 'Exit casino' }).waitFor()
  await tourCasino(page)
  if (process.env.REVIEW_SLOTS) {
    return
  }
  const exit = page.getByRole('button', { name: 'Exit casino' })
  await exit.click()
  await page.waitForTimeout(600)
  assert.equal(await page.locator('.casino').count(), 0, 'Exit must leave the player outside')
  await enterCasino(page)
  await page.getByRole('button', { name: 'Skip' }).click()
  await exit.waitFor()
  await page.keyboard.press('Space')
  await page.waitForTimeout(300)
  await checkCasinoView(page, true)
  assert.ok(await exit.isVisible(), 'Space after Skip must keep the player inside')
  await exit.click()
}
async function reviewCombat(page, device) {
  const { width, height } = page.viewportSize()
  const zoom = Math.max(width / 512, height / 366)
  async function fire(label, dx, dy) {
    const x = width / 2 + dx * zoom
    const y = height / 2 + (dy - 2) * zoom
    if (device === 'mobile') {
      await page.touchscreen.tap(x, y)
    } else {
      await page.mouse.click(x, y)
    }
    await page.waitForTimeout(240)
    await page.screenshot({ path: `tmp/screens/combat-${device}-${label}.png` })
    await page.waitForTimeout(1350)
    await page.screenshot({ path: `tmp/screens/combat-${device}-${label}-response.png` })
  }
  // Shoot the crew during their opening stop. Then meet the diner customer
  // and the casino host on their own routes in fresh standalone sessions.
  await page.waitForTimeout(850)
  await fire('crew', 42, -22)
  async function visit(x, y, ms) {
    await page.reload()
    await enterGame(page)
    await page.getByText('Offline', { exact: true }).waitFor()
    await page.evaluate((point) => window.reviewTravel.sync(point, 0, false, false, 0), [x, y])
    await page.waitForTimeout(ms)
  }
  await visit(658, 2300, 6000)
  await fire('diner', -48, -25)
  await visit(1816, 1310, 3800)
  await fire('host', -66, -20)
}

async function reviewMap(page) {
  const device = page.viewportSize().width < 500 ? 'mobile' : 'desktop'
  const expanded = await page.evaluate(() => window.reviewTravel.nav.open([2048, 645]))
  async function overview() {
    const button = page.getByRole('button', { name: 'Open city map' })
    if (await button.isVisible()) {
      if (device === 'mobile') {
        await button.tap()
      } else {
        await button.click()
      }
      await page.waitForTimeout(1900)
      await page.getByRole('button', { name: 'Close city map' }).click()
      await page.waitForTimeout(500)
    }
  }
  async function street(name, x, y, key, ms) {
    await page.evaluate(
      (point) => {
        const travel = window.reviewTravel
        if (!travel.nav.open(point)) {
          throw new Error(`Blocked camera stop ${point}`)
        }
        travel.sync(point, 0, false, false, 0)
      },
      [x, y]
    )
    await page.waitForTimeout(500)
    await page.keyboard.down(key)
    await page.waitForTimeout(ms)
    await page.keyboard.up(key)
    await page.waitForTimeout(300)
    const end = await page.evaluate(() => window.reviewTravel.feet)
    assert(Math.hypot(end[0] - x, end[1] - y) > ms * 0.08, `${name} walk stopped early`)
    if (expanded) {
      await page.screenshot({ path: `tmp/screens/map-${device}-${name}.png` })
    }
  }
  await page.waitForTimeout(1300)
  if (process.env.REVIEW_MAP === 'combat') {
    return reviewCombat(page, device)
  }
  if (process.env.REVIEW_MAP === 'life' && expanded) {
    await page.waitForTimeout(2400)
    await street('canal', 780, 645, 'd', 1250)
    await street('works', 3140, 570, 'd', 800)
    await street('claw', 3550, 350, 'd', 820)
    await page.waitForTimeout(1600)
    await street('toll', 970, 1300, 'd', 1710)
    await street('motel', 808, 1946, 'd', 360)
    await street('vows', 1160, 1983, 'd', 430)
    await page.waitForTimeout(2800)
    await street('court', 470, 2422, 'd', 530)
    await page.waitForTimeout(3200)
    await street('roulette', 1875, 1570, 'd', 1050)
    await street('pool', 3170, 2190, 'd', 1040)
    await page.waitForTimeout(1700)
    return
  }
  const minimap = process.env.REVIEW_MAP === 'minimap'
  if (minimap) {
    await overview()
  }
  await street('bridge', 780, 645, 'd', 1250)
  await street('foundry', expanded ? 3140 : 1440, 570, 'd', 800)
  if (minimap) {
    await overview()
    if (expanded) {
      await street('pool', 3170, 2190, 'd', 1040)
      await overview()
    }
    return
  }
  if (!expanded) {
    await street('casino', 214, 980, 'd', 750)
    await street('diner', 550, 1020, 'd', 700)
    return
  }
  await street('bar', 1100, 956, 'd', 960)
  await street('dive', 2730, 955, 'd', 940)
  await street('arch', 910, 1300, 'd', 1980)
  await street('casino', 2018, 1360, 'w', 710)
  await street('pawn', 2280, 1340, 'd', 950)
  await street('roulette', 1875, 1570, 'd', 1050)
  await street('club', 320, 1982, 'd', 650)
  await street('motel', 808, 1946, 'd', 360)
  await street('chapel', 1160, 1983, 'd', 430)
  await street('diner', 550, 2255, 'd', 860)
  await street('estates', 3376, 1580, 's', 1280)
  await street('pool', 3170, 2190, 'd', 1040)
  await street('south', 2048, 1920, 's', 1670)
}

const southOfStation = /Casino|Canal Houses/u
async function route(page) {
  await page.locator('#game canvas').waitFor()
  await page.getByText('Offline', { exact: true }).waitFor()
  if (process.env.REVIEW_MAP) {
    return reviewMap(page)
  }
  if (reviewCasino) {
    return reviewFloor(page)
  }
  if (process.env.REVIEW_CRITICAL) {
    return reviewCritical(page)
  }
  if (process.env.REVIEW_SHOTGUN) {
    const { width, height } = page.viewportSize()
    await page.waitForTimeout(650)
    await page.keyboard.down('s')
    await page.keyboard.down('d')
    await page.waitForTimeout(378)
    await page.keyboard.up('s')
    await page.keyboard.up('d')
    await page.waitForTimeout(850)
    await page.mouse.move(width * 0.78, height / 2 + 125)
    await page.keyboard.down('Space')
    await page.waitForTimeout(1160)
    await page.keyboard.up('Space')
    await page.waitForTimeout(960)
    await page.mouse.move(width * 0.16, height / 2 - 5)
    await page.keyboard.down('d')
    await page.mouse.click(width * 0.16, height / 2 - 5)
    await page.waitForTimeout(510)
    await page.keyboard.up('d')
    await page.waitForTimeout(1100)
    return
  }
  if (process.env.REVIEW_RPG || process.env.REVIEW_AK) {
    // Seed 44 puts the RPG west of the station. Compare a pistol shot with the crossing blast.
    const { width, height } = page.viewportSize()
    const fire = (x, y) => (width < 500 ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
    await page.waitForTimeout(600)
    await fire(width * 0.82, height / 2 - 5)
    await page.waitForTimeout(450)
    await page.keyboard.down('a')
    if (process.env.REVIEW_AK) {
      await page.keyboard.down('s')
      await page.waitForTimeout(350)
      await page.keyboard.up('s')
    } else {
      await page.waitForTimeout(540)
    }
    await page.keyboard.up('a')
    await page.waitForTimeout(850)
    if (process.env.REVIEW_AK) {
      await page.keyboard.down('Space')
      await page.waitForTimeout(1080)
      await page.keyboard.up('Space')
    }
    await fire(width * 0.79, height / 2 + 180)
    await page.waitForTimeout(1350)
    await fire(width * 0.18, height / 2 - 5)
    await page.waitForTimeout(1450)
    await page.keyboard.down('d')
    await fire(width * 0.8, height / 2 + 40)
    await page.waitForTimeout(640)
    await page.keyboard.up('d')
    await page.waitForTimeout(820)
    return
  }
  await cityRoute(page)
}

async function cityRoute(page) {
  if (reviewCrown) {
    await earnPoint(page)
    await page.waitForTimeout(1300)
    await page.keyboard.down('s')
    await page.waitForTimeout(650)
    await page.keyboard.up('s')
    await page.waitForTimeout(900)
    return
  }
  if (process.env.REVIEW_SCORES) {
    await page.waitForTimeout(800)
    const trophy = page.locator('.score-button')
    if (await trophy.count()) {
      await trophy.click()
    }
    await page.waitForTimeout(1800)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(600)
    return
  }
  if (process.env.REVIEW_ORB) {
    // Seed 44 puts the orb on the crossing south of Station Square.
    const { width, height } = page.viewportSize()
    const shoot = (x) =>
      width < 500 ? page.touchscreen.tap(x, height / 2 - 5) : page.mouse.click(x, height / 2 - 5)
    await page.waitForTimeout(700)
    await shoot(width * 0.16)
    await page.waitForTimeout(500)
    await page.keyboard.down('s')
    await page.waitForTimeout(720)
    await page.keyboard.up('s')
    await page.waitForTimeout(800)
    await shoot(width * 0.84)
    await page.waitForTimeout(550)
    await shoot(width * 0.16)
    await page.waitForTimeout(650)
    await page.keyboard.down('Space')
    await page.waitForTimeout(1400)
    await page.keyboard.up('Space')
    await page.waitForTimeout(550)
    return
  }
  if (process.env.REVIEW_HEARTS) {
    // Seed 44 places the nearest heart 72 pixels east of Station Square.
    const { width, height } = page.viewportSize()
    const zoom = Math.max(width / 512, height / 366)
    await page.waitForTimeout(1150)
    const pointer =
      width < 500 ? page.touchscreen.tap.bind(page.touchscreen) : page.mouse.click.bind(page.mouse)
    await pointer(width / 2 + 54 * zoom, height / 2 - 24 * zoom)
    await page.waitForTimeout(1700)
    await page.keyboard.down('d')
    await page.waitForTimeout(650)
    await page.keyboard.up('d')
    await page.waitForTimeout(2400)
    return
  }
  if (process.env.REVIEW_AUDIO) {
    const { width, height } = page.viewportSize()
    const zoom = Math.max(width / 512, height / 366)
    const shoot = (x, y) => (width < 500 ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
    await page.waitForTimeout(1150)
    await shoot(width / 2 + 54 * zoom, height / 2 - 24 * zoom)
    await page.waitForTimeout(1700)
    await shoot(width * 0.17, height / 2)
    await page.waitForTimeout(170)
    await shoot(width * 0.84, height / 2)
    await fleeSquare(page)
    return
  }
  if (process.env.REVIEW_STICKS) {
    await page.waitForTimeout(750)
    if (page.viewportSize().width < 500) {
      await sticks(page)
      await page.setViewportSize({ width: 844, height: 390 })
      await page.waitForTimeout(650)
      await sticks(page)
    } else {
      await desktopFire(page, false)
    }
    await page.waitForTimeout(700)
    return
  }
  if (process.env.REVIEW_CITY) {
    // Watch the queue, then cross the avenue and follow the diner party west.
    // Keep key durations on the browser clock. Reach the cliff edge
    // before turning south so a delayed keyup cannot hit the street lamp.
    await page.evaluate(async () => {
      const pause = (ms) => new Promise((resume) => setTimeout(resume, ms))
      const walk = async (key, ms) => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key }))
        await pause(ms)
        window.dispatchEvent(new KeyboardEvent('keyup', { key }))
      }
      await pause(36_000)
      await walk('d', 580)
      await pause(12_000)
      await walk('d', 1400)
      await walk('s', 3460)
      await walk('a', 1450)
      await pause(5700)
      await walk('a', 750)
      await pause(1300)
      await walk('a', 710)
      await pause(1250)
      await walk('a', 750)
      await pause(8500)
    })
    await page.locator('.location span').filter({ hasText: southOfStation }).waitFor({ timeout: 2000 })
    return
  }
  // Watch the square undisturbed before replaying the pursuit in a fresh city.
  await page.waitForTimeout(1150)
  const size = page.viewportSize()
  // A disturbance on empty pavement lets the witnesses finish their reactions.
  if (size.width < 500) {
    await page.touchscreen.tap(118, 422)
  } else {
    await page.mouse.click(545, 360)
  }
  await page.waitForTimeout(5400)
  await page.reload()
  await enterGame(page)
  await page.getByText('Offline', { exact: true }).waitFor()
  // Watch the first encounter and the partners leaving for Market Row.
  await page.waitForTimeout(42_000)
  await page.keyboard.down('s')
  // Use the asphalt beside the crossing to time the turn even on slow frames.
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#game canvas')
    const { width, height } = canvas
    const scale = Math.max(width / 512, height / 366)
    const [r, g, b] = canvas
      .getContext('2d')
      .getImageData(width / 2 + 40 * scale, height / 2 - 5 * scale, 1, 1).data
    return r === 69 && g === 65 && b === 74
  })
  await page.keyboard.up('s')
  await page.keyboard.down('d')
  await page.locator('.location span').filter({ hasText: 'The Foundry' }).waitFor({ timeout: 32_000 })
  await page.waitForTimeout(2620)
  await page.keyboard.up('d')
  // The visiting crew member passes between the two industrial hangouts.
  await page.waitForTimeout(26_000)
  await page.reload()
  await enterGame(page)
  await page.getByText('Offline', { exact: true }).waitFor()
  await page.waitForTimeout(550)
  async function marketWalk(key, ms) {
    await page.keyboard.down(key)
    await page.waitForTimeout(ms)
    await page.keyboard.up(key)
  }
  await marketWalk('s', 680)
  await marketWalk('a', 2650)
  await marketWalk('w', 850)
  await page.waitForTimeout(8900)
  await page.reload()
  await enterGame(page)
  await page.getByText('Offline', { exact: true }).waitFor()
  await page.waitForTimeout(1150)
  const { width, height } = page.viewportSize()
  const aim = (x, y) => (width < 500 ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
  const zoom = Math.max(width / 512, height / 366)
  const point = (x, y) => aim(Math.round(width / 2 + x * zoom), Math.round(height / 2 + y * zoom))
  // Catch the mint visitor on the opening walk. Hold through recoil,
  // the sprint, the bent recovery pose and the return to the route.
  await point(33, -60)
  await page.waitForTimeout(4300)
  await page.reload()
  await enterGame(page)
  await page.getByText('Offline', { exact: true }).waitFor()
  await page.waitForTimeout(1150)
  // Provoke the Crosswalk Crew and lead them around obstacles.
  await point(54, -24)
  await fleeSquare(page)
  await aim(Math.round(width * 0.84), height / 2 - 5)
  await page.waitForTimeout(1400)
  await page.keyboard.down('s')
  await aim(Math.round(width * 0.17), Math.round(height * 0.58))
  await page.waitForTimeout(170)
  await aim(Math.round(width * 0.88), height / 2 - 5)
  await page.waitForTimeout(170)
  await aim(Math.round(width * 0.75), Math.round(height * 0.67))
  await page.waitForTimeout(410)
  await page.keyboard.up('s')
  if (width >= 500) {
    await page.mouse.move(960, 125, { steps: 22 })
    await page.mouse.move(305, 125, { steps: 30 })
    await page.mouse.move(230, 355, { steps: 18 })
  } else {
    await page.waitForTimeout(1700)
  }
  const menu = page.locator('.city summary')
  if (await menu.count()) {
    await menu.click()
    await page.waitForTimeout(700)
    await page.getByRole('button', { name: 'Red Bridge', exact: true }).click()
  }
  await page.waitForTimeout(1500)
  await page.keyboard.down('ArrowRight')
  if (width >= 500) {
    await page.mouse.move(230, 355)
    await page.waitForTimeout(350)
    await page.keyboard.press('Space')
  }
  await page.waitForTimeout(800)
  await page.keyboard.up('ArrowRight')
}

async function reviewUnlock(page) {
  await page.locator('.move').waitFor({ state: 'attached' })
  await page.waitForTimeout(1500)
  const button = page.getByRole('button', { name: 'Tap for sound' })
  if (await button.isVisible()) {
    await button.tap()
  }
  await page.waitForTimeout(900)
  await page.keyboard.down('s')
  await page.waitForTimeout(650)
  await page.keyboard.up('s')
  await page.waitForTimeout(500)
}

async function enterGame(page) {
  // Historical builds open directly in Station Square.
  const button = page.getByRole('button', { name: 'Play', exact: true })
  if (await button.count()) {
    await play(page)
  }
}

async function reviewStart(page, isMobile) {
  const button = page.getByRole('button', { name: 'Play', exact: true })
  await page.waitForTimeout(8700)
  if (await button.count()) {
    if (isMobile) {
      await button.tap()
    } else {
      await button.hover()
      await page.waitForTimeout(550)
      await page.mouse.down()
      await page.waitForTimeout(350)
      await page.mouse.up()
    }
  }
  await page.getByText('Offline', { exact: true }).waitFor()
  await page.waitForTimeout(1300)
  await page.keyboard.down('d')
  await page.waitForTimeout(600)
  await page.keyboard.up('d')
  await page.waitForTimeout(800)
}

async function record(browser, url, dir, viewport, isMobile) {
  const page = await browser.newPage({
    viewport,
    isMobile,
    hasTouch: isMobile,
    offline: true,
    recordVideo: { dir, size: viewport },
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('requestfailed', (request) => errors.push(request.url()))
  const baseSeed = process.env.REVIEW_AK ? 42 : 44
  const weaponSeed = process.env.REVIEW_SHOTGUN ? 43 : baseSeed
  await page.addInitScript(
    (seed) => {
      const draw = crypto.getRandomValues.bind(crypto)
      crypto.getRandomValues = (values) =>
        values instanceof Uint32Array && values.length === 1 ? values.fill(seed) : draw(values)
    },
    process.env.REVIEW_CITY ? 11 : weaponSeed
  )
  if (isMobile && process.env.REVIEW_UNLOCK) {
    await requireTap(page)
  }
  await page.goto(url)
  if (!process.env.REVIEW_START) {
    await enterGame(page)
  }
  if (process.env.REVIEW_START) {
    await reviewStart(page, isMobile)
  } else if (process.env.REVIEW_DAMAGE) {
    // Watch the rivals move apart between volleys at the south crossing.
    await page.getByText('Offline', { exact: true }).waitFor()
    await page.waitForTimeout(11_500)
  } else if (process.env.REVIEW_UNLOCK) {
    await reviewUnlock(page)
  } else if (process.env.REVIEW_ROUND) {
    await reviewRound(page)
  } else {
    await route(page)
  }
  const video = page.video()
  await page.close()
  assert.deepEqual(errors, [])
  assert.ok(video, 'Playwright did not record a video')
  const file = await video.path()
  assert.ok(statSync(file).size, `Empty recording: ${file}`)
  return file
}

const initial = !process.argv[2] && spawnSync('git', ['rev-parse', '--verify', 'HEAD']).status !== 0
const commit = initial ? undefined : resolveBase(process.argv[2])
const output = 'tmp/review'
mkdirSync(output, { recursive: true })
const scratch = mkdtempSync('tmp/review-')
try {
  console.log(commit ? `Before: ${commit} · After: working tree` : 'Initial working tree recording')
  const before = commit && build(extractBase(commit, scratch))
  const after = build(
    process.env.REVIEW_MAP || process.env.REVIEW_ROUND || reviewCasino ? reviewFixture(scratch) : '.'
  )
  const { chromium } = await import('playwright')
  const browser = await chromium.launch()
  async function pair(url, label) {
    // Avoid competing encoders during the city and casino walks.
    if (process.env.REVIEW_CITY || reviewCasino) {
      const desktop = await record(browser, url, scratch, { width: 1280, height: 720 }, false)
      const mobile = await record(browser, url, scratch, { width: 390, height: 844 }, true)
      return { [`desktop-${label}`]: desktop, [`mobile-${label}`]: mobile }
    }
    const [desktop, mobile] = await Promise.all([
      record(browser, url, scratch, { width: 1280, height: 720 }, false),
      record(browser, url, scratch, { width: 390, height: 844 }, true),
    ])
    return { [`desktop-${label}`]: desktop, [`mobile-${label}`]: mobile }
  }
  try {
    const first = before ? await pair(before, 'before') : {}
    const second = await pair(after, 'after')
    if (process.env.REVIEW_ONLINE) {
      function online(label, archive) {
        execFileSync(process.execPath, ['tests/online.mjs', '--record', scratch, label, archive], {
          stdio: 'inherit',
        })
        for (const size of ['desktop', 'mobile']) {
          const key = `online-${size}-${label}`
          second[key] = `${scratch}/${key}.webm`
        }
      }
      if (before) {
        online('before', `${scratch}/base/dist/stick-mmo.zip`)
      }
      online('after', 'dist/stick-mmo.zip')
    }
    const marker = `${output}/base.txt`
    writeFileSync(`${scratch}/base.txt`, `${commit ?? 'No base commit'}\n`)
    rmSync(marker, { force: true })
    for (const [name, file] of Object.entries({ ...first, ...second })) {
      const target = `${output}/${name}.webm`
      renameSync(file, target)
      console.log(target)
    }
    renameSync(`${scratch}/base.txt`, marker)
  } finally {
    await browser.close()
  }
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
