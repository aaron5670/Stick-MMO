import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, mkdtempDisposableSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { unzipSync } from 'fflate'
import { chromium, webkit } from 'playwright'
import { expectPistol } from './aim.mjs'
import { checkCrowd, checkExchange, checkReplies, checkWalk, clearShots, monitorShots } from './audio.mjs'
import { checkCrown, earnPoint, repeatPress } from './crown.mjs'
import { desktopFire } from './desktop-fire.mjs'
import { watchGreeting } from './greetings.mjs'
import { emulateIOS } from './install.mjs'
import { reachTerminal } from './keyboard.mjs'
import { checkMobileAudio } from './mobile-audio.mjs'
import { interceptMovement, recordMovement } from './movement.mjs'
import { fleeSquare } from './pursuit.mjs'
import { watchRivals } from './rivals.mjs'
import { play } from './start-screen.mjs'
import { releaseLeft, sticks } from './sticks.mjs'

const [, , mode, recording, label, archive] = process.argv
if (mode !== undefined) {
  assert.equal(mode, '--record')
  assert(recording && archive && (label === 'before' || label === 'after'))
}
const folder = process.env.WEBKIT ? 'tmp/webkit/' : 'tmp/screens/'
const engine = process.env.WEBKIT ? webkit : chromium
const errors = []
const bundle = mkdtempDisposableSync(join(tmpdir(), 'stick-mmo-'))
mkdirSync(folder, { recursive: true })
const files = unzipSync(readFileSync(archive ?? 'dist/stick-mmo.zip'))
const command = Buffer.from(files.Procfile).toString().trim()
assert.equal(command, 'web: node server/index.mjs')
assert.ok(files['.platform/nginx/conf.d/elasticbeanstalk/01-game.conf'])
for (const [name, bytes] of Object.entries(files)) {
  assert.ok(!(name.startsWith('/') || name.includes('..') || name.includes('node_modules')))
  const path = join(bundle.path, name)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, bytes)
}
const listener = createServer()
listener.listen(0, '127.0.0.1')
await once(listener, 'listening')
const { port } = listener.address()
await new Promise((resolve) => listener.close(resolve))
const origin = `http://127.0.0.1:${port}`
function boot() {
  return spawn(process.execPath, ['server/index.mjs'], {
    cwd: bundle.path,
    env: { NODE_ENV: 'production', PORT: String(port) },
    stdio: 'inherit',
  })
}
async function stop(child) {
  if (child.exitCode !== null || child.signalCode !== null) {
    return
  }
  const exit = once(child, 'exit')
  child.kill('SIGTERM')
  await exit
}
async function ready() {
  for (let i = 0; i < 60; i += 1) {
    // biome-ignore lint/performance/noAwaitInLoops: Retry readiness sequentially until the process is listening.
    const res = await fetch(`${origin}/__healthcheck`).catch(() => null)
    if (res?.ok) {
      return
    }
    await wait(100)
  }
  throw new Error('Packaged server did not start')
}
async function shot(page, name) {
  await page.screenshot({ path: `${folder}${name}.png` })
}
async function visit(browser, phone = false) {
  const viewport = phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }
  const page = await browser.newPage({
    viewport,
    hasTouch: phone,
    isMobile: phone,
    recordVideo: recording ? { dir: recording, size: viewport } : undefined,
  })
  page.setDefaultTimeout(10_000)
  page.on('pageerror', (err) => {
    errors.push(err.message)
    console.error(err)
  })
  page.on('request', (req) => {
    if (req.url().startsWith('http') && !req.url().startsWith(origin)) {
      errors.push(req.url())
    }
  })
  if (!recording) {
    await monitorShots(page)
  }
  if (recording && phone && process.env.REVIEW_INSTALL) {
    await emulateIOS(page)
  }
  if (recording && process.env.REVIEW_MOVEMENT) {
    await interceptMovement(page)
  }
  await page.goto(origin)
  if (!recording || (await page.locator('#start-screen').count())) {
    await play(page)
  }
  await page.locator('#game canvas').waitFor()
  return page
}

async function online(page, count) {
  await page.getByText(`${count} online`, { exact: true }).waitFor()
}

// The mint head and ring belong only to remote players. Check actual canvas
// pixels in the other browser, independent of both clients' simulation state.
async function walker(page, area) {
  await page.waitForFunction((box) => {
    const canvas = document.querySelector('#game canvas')
    const { data } = canvas.getContext('2d').getImageData(...(box ?? [0, 0, canvas.width, canvas.height]))
    let mint = 0
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] === 45 && data[i + 1] === 255 && data[i + 2] === 177) {
        mint += 1
      }
    }
    return box ? mint > 80 : mint < 10
  }, area)
}

// Include up to ten pixels of sideways stagger on each side of the lit head.
async function reaction(page, x, y) {
  await page.waitForFunction(
    ([cx, cy]) => {
      const canvas = document.querySelector('#game canvas')
      const { data } = canvas.getContext('2d').getImageData(cx - 22, cy - 12, 44, 24)
      let white = 0
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] >= 249 && data[i + 1] >= 242 && data[i + 2] >= 200) {
          white += 1
        }
      }
      return white > 200
    },
    [x, y],
    { timeout: 4000 }
  )
}

// Check the wine-red pool beneath the same player from both cameras.
async function bloodPool(page, x, y) {
  await page.waitForFunction(
    ([cx, cy]) => {
      const canvas = document.querySelector('#game canvas')
      const { data } = canvas.getContext('2d').getImageData(cx - 50, cy - 20, 100, 45)
      let pixels = 0
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] === 163 && data[i + 1] === 9 && data[i + 2] === 36) {
          pixels += 1
        }
      }
      return pixels > 50
    },
    [x, y],
    { timeout: 3000 }
  )
}

async function health(page, hp) {
  const bar = page.getByRole('meter', { name: 'Health' })
  await bar.and(page.locator(`[aria-valuenow="${hp}"]`)).waitFor()
  assert.equal(await bar.textContent(), `${hp}/100`)
}

async function defeat(a, b) {
  await health(b, 80)
  async function nextHit(hp) {
    await wait(180)
    await a.mouse.click(740, 395)
    await health(b, hp)
    if (hp === 20) {
      await shot(b, 'health-low')
    }
    if (hp > 0) {
      await nextHit(hp - 10)
    }
  }
  await nextHit(70)
  await b.getByText('Defeated · Station Square in 3s').waitFor()
  await walker(a, null)
  await b.touchscreen.tap(103, 417)
  await b.getByText('Defeated · Station Square in 2s').waitFor()
  await shot(b, 'health-defeated')
  await health(b, 100)
  await health(a, 90)
  await walker(a, [720, 340, 50, 65])
  await shot(b, 'health-respawn')
}

// Read the walker's current position from the rendered scene, including the
// pre-accessory red head colour when recording an older build.
async function headPosition(page, box, colours, crossing) {
  const centre = await page.waitForFunction(
    ({ area, palette, south }) => {
      const canvas = document.querySelector('#game canvas')
      const { data, width } = canvas.getContext('2d').getImageData(...area)
      let sum = 0
      let rows = 0
      let count = 0
      for (let i = 0; i < data.length; i += 4) {
        const rgb = data[i] * 65_536 + data[i + 1] * 256 + data[i + 2]
        if (palette.includes(rgb)) {
          sum += (i / 4) % width
          rows += Math.floor(i / 4 / width)
          count += 1
        }
      }
      const x = area[0] + sum / count
      if (south) {
        return count > 100 && x > 605 && x < 690 && x
      }
      return count > 40 && [x, area[1] + rows / count]
    },
    { area: box, palette: colours, south: crossing },
    // Respawn can finish just as the partners leave this patch. Allow
    // the next patrol pass before testing the two tightly spaced replies.
    { timeout: crossing ? 10_000 : 18_000 }
  )
  return centre.jsonValue()
}

// Bean's reply follows the first hit by 250 ms, before Flip can answer again.
async function gangEncounter(a, b) {
  // Wait for clear space above the second player. The pair now leaves
  // the square and the height of the purple cap changes along the way.
  const [x, y] = await headPosition(a, [660, 240, 165, 94], [0xc3_70_ff], false)
  await Promise.all([clearShots(a), clearShots(b)])
  // Aim above the exposed chin so the shot clears the nearer player's head.
  await a.mouse.click(x, y - 5)
  // Sample on animation frames so locator backoff cannot skip the short
  // interval between the two replies.
  await a.waitForFunction(() => document.querySelector('[role="meter"]')?.textContent === '80/100')
  await health(a, 70)
  await health(b, 100)
  await Promise.all([checkReplies(a, 2), checkReplies(b, 3)])
  await Promise.all([shot(a, 'gang-desktop'), shot(b, 'gang-mobile')])
}

async function together(a, b) {
  await Promise.all([walker(a, [720, 340, 50, 65]), walker(b, [80, 370, 50, 65])])
  await shot(a, 'online-desktop')
  await shot(b, 'online-mobile')
  const reconnects = []
  const reopened = (socket) => reconnects.push(socket.url())
  a.on('websocket', reopened)
  b.on('websocket', reopened)
  await a.mouse.move(300, 395)
  await Promise.all([expectPistol(a, 595, 395), expectPistol(b, 61, 417)])
  await shot(b, 'online-aim')
  await Promise.all([clearShots(a), clearShots(b)])
  // Dispatch the burst on the same press. A second Playwright round trip can
  // outlast the 100 ms recovery and turn a rejected press into a real shot.
  await a.locator('#game canvas').evaluate((canvas) => {
    canvas.addEventListener(
      'pointerdown',
      () => {
        for (let i = 0; i < 50; i += 1) {
          canvas.dispatchEvent(
            new PointerEvent('pointerdown', { pointerType: 'mouse', button: 0, clientX: 400, clientY: 400 })
          )
        }
      },
      { once: true }
    )
  })
  await a.mouse.click(740, 395)
  await Promise.all([reaction(a, 740, 375), reaction(b, 195, 399)])
  await Promise.all([health(a, 100), health(b, 90)])
  await Promise.all([shot(a, 'online-pistol'), shot(b, 'online-hit')])
  await wait(125)
  await a.mouse.click(740, 395)
  await Promise.all([reaction(a, 740, 375), reaction(b, 195, 399)])
  await wait(150)
  if (process.env.WEBKIT) {
    await b.touchscreen.tap(103, 417)
  } else {
    await releaseLeft(b)
  }
  await Promise.all([reaction(a, 640, 375), reaction(b, 103, 399)])
  await health(a, 90)
  await shot(a, 'health-hit')
  await Promise.all([checkExchange(a, 1, 2, 1), checkExchange(b, -1, 1, 2)])
  await Promise.all([bloodPool(a, 740, 448), bloodPool(b, 195, 466)])
  await defeat(a, b)
  await gangEncounter(a, b)
  await a.mouse.move(270, 395)
  await a.keyboard.down('d')
  await walker(b, [145, 370, 32, 55])
  await expectPistol(a, 595, 395)
  await wait(400)
  await a.keyboard.up('d')
  await walker(b, [145, 370, 32, 55])
  await b.keyboard.down('s')
  await b.touchscreen.tap(345, 417)
  await walker(a, [640, 550, 80, 65])
  await b.keyboard.up('s')
  await shot(a, 'online-walking')
  assert.deepEqual(reconnects, [], 'Shooting should keep both original connections')
  a.off('websocket', reopened)
  b.off('websocket', reopened)
  await b.reload()
  await online(a, 1)
  assert(await b.getByRole('button', { name: 'Play', exact: true }).isVisible())
  await play(b)
  await Promise.all([online(a, 2), online(b, 2)])
  await walker(a, [525, 340, 100, 65])
  await checkWalk(a, b)
  if (!process.env.WEBKIT) {
    await sticks(b, `${folder}sticks-online.png`)
    await b.setViewportSize({ width: 667, height: 320 })
    await wait(350)
    await sticks(b, `${folder}sticks-online-landscape.png`)
    await online(a, 2)
  }
  await b.locator('.score-button').tap()
  await b.locator('.leaderboard li').nth(1).waitFor()
  await shot(b, 'ranking-landscape')
  await a.locator('.score-button').click()
  await a.locator('.leaderboard li').nth(1).waitFor()
  await b.close()
  await online(a, 1)
  await a.locator('.leaderboard li').nth(1).waitFor({ state: 'detached' })
  assert.equal(await a.locator('.leaderboard li[aria-current]').count(), 1)
  await a.keyboard.press('Escape')
  await walker(a, null)
}

// Presence can arrive before the first street frame on reconnect. Wait for
// the red walker to reach the open part of the south crossing.
async function provokeWalker(page) {
  const x = await headPosition(page, [425, 508, 390, 56], [0xff_54_4b, 0xff_65_4b], true)
  await page.mouse.click(x, 553)
}

async function rideAfterReconnect(page) {
  await reachTerminal(page)
  const location = page.locator('.location span')
  await location.filter({ hasText: 'West Cable Car' }).and(page.locator('[aria-busy="false"]')).waitFor()
  await page.getByRole('button', { name: 'Ride cable car' }).click()
  await page.locator('.location').getByText('Cable Car', { exact: true }).waitFor()
  await page.locator('.location').getByText('East Cable Car', { exact: true }).waitFor()
}

async function reviewArrow(a, b) {
  await earnPoint(a)
  await b.keyboard.down('d')
  await wait(750)
  await b.keyboard.up('d')
  await wait(400)
  if (label === 'after') {
    await b.getByRole('img', { name: 'Leader to the west' }).waitFor()
    assert.equal(await a.locator('.crown-arrow').isVisible(), false)
    await shot(b, 'arrow-west')
  }
  await wait(800)
  await b.keyboard.down('a')
  await wait(750)
  await b.keyboard.up('a')
  if (label === 'after') {
    await b.locator('.crown-arrow').waitFor({ state: 'hidden' })
    await walker(b, [0, 330, 300, 160])
  }
  await wait(800)
}

async function recordWalk(a, b) {
  if (process.env.REVIEW_ARROW) {
    await reviewArrow(a, b)
  } else if (process.env.REVIEW_CROWN) {
    await earnPoint(a)
    if (label === 'after') {
      await Promise.all([checkCrown(a, 640, 282), checkCrown(b, 103, 338)])
    }
    await wait(1200)
    await repeatPress(b, 10, () => b.touchscreen.tap(103, 417))
    await b.locator('.score-button').getByText('1', { exact: true }).waitFor()
    if (label === 'after') {
      await Promise.all([checkCrown(a, 740, 310), checkCrown(b, 195, 312)])
    }
    await wait(1800)
  } else if (process.env.REVIEW_SCORES) {
    await wait(800)
    if (await a.locator('.score-button').count()) {
      await a.locator('.score-button').click()
      await b.locator('.score-button').tap()
    }
    await wait(2000)
  } else if (process.env.REVIEW_INSTALL) {
    await wait(800)
    const install = b.getByRole('button', { name: 'Install App' })
    if (await install.isVisible()) {
      await install.tap()
    }
    await wait(1600)
    await b.keyboard.press('Escape')
    await wait(600)
  } else if (process.env.REVIEW_MOVEMENT) {
    await recordMovement(a, b)
  } else {
    // Both cameras see the same disturbance and recovery.
    await wait(900)
    await a.mouse.click(545, 360)
    await wait(5400)
    await fleeSquare(a)
    // Keep the second camera in the square for the departure and the
    // non-escalating meeting on the south crossing.
    await wait(35_000)
  }
  await Promise.all([a.close(), b.close()])
  await a.video().saveAs(join(recording, `online-desktop-${label}.webm`))
  await b.video().saveAs(join(recording, `online-mobile-${label}.webm`))
}

const instance = await engine.launch()
let server = boot()
try {
  await ready()
  const a = await visit(instance)
  await online(a, 1)
  assert(await a.getByRole('button', { name: 'Install App' }).isHidden())
  if (!recording) {
    await a.keyboard.press('Shift')
    await watchGreeting(a)
    await checkCrowd(a)
    await shot(a, 'greeting-online')
    await watchRivals(a)
    await checkReplies(a, 2)
    await health(a, 100)
    await shot(a, 'rivals-online')
  }
  const b = await visit(instance, true)
  await Promise.all([online(a, 2), online(b, 2)])
  if (recording) {
    await recordWalk(a, b)
  } else {
    await b.keyboard.press('Shift')
    await together(a, b)
    const version = await a.locator('meta[name="game-version"]').getAttribute('content')
    await stop(server)
    await a.getByText('Reconnecting…', { exact: true }).waitFor()
    server = boot()
    await ready()
    const restarted = await fetch(`${origin}/version`)
    assert.equal(
      (await restarted.json()).version,
      version,
      'Restarting the same release keeps audio unlocked'
    )
    await online(a, 1)
    await health(a, 100)
    await clearShots(a)
    await provokeWalker(a)
    await health(a, 90)
    await checkReplies(a, 1)
    await shot(a, 'online-defender')
    await rideAfterReconnect(a)
    await a.reload()
    await play(a)
    await online(a, 1)
    await desktopFire(a)
    console.log(
      'Clean ZIP passed health check, greetings, autonomous rivals, gang and solo retaliation, two-way damage, defeat, respawn, pistol flashes, positional player and NPC audio, movement, collision, reload, leave, reconnect and cable car'
    )
  }
  if (!(recording || process.env.WEBKIT)) {
    const { checkInstall } = await import('./pwa.mjs')
    await checkInstall(instance, origin)
    await checkMobileAudio(instance, origin)
  }
  assert.deepEqual(errors, [])
} finally {
  await instance.close()
  await stop(server)
  bundle.remove()
}
