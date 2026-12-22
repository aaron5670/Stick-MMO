import type Phaser from 'phaser'
import type { Ticket, WheelAction, WheelView } from '../../core/city/roulette.ts'
import { chips, color, groups, pays, stake } from '../../core/city/roulette.ts'
import { artist } from './wheel.ts'

type Guest = WheelView['guests'][number]
const names = ['1st 12', '2nd 12', '3rd 12', ...groups]
const paints = ['#67ffff', '#ff88be', '#ceff50', '#ffbd5b']
function button(label: string, action: () => void) {
  const b = document.createElement('button')
  b.textContent = label
  b.onclick = action
  return b
}
function call(v: WheelView, g: Guest) {
  if (v.spinning) {
    return 'No more bets!'
  }
  if (v.result >= 0) {
    const net = g.net > 0 ? `+${g.net}` : String(g.net)
    return `${v.result}  ${color(v.result)}  ★  ${g.ticket.length ? net : 'Next round soon'}`
  }
  if (g.ticket.length) {
    return 'Locked in'
  }
  return 'Place your bets'
}
function banter(v: WheelView, g: Guest) {
  if (v.spinning) {
    return 'Look at my ball, you pervert!'
  }
  if (v.result >= 0 && g.ticket.length) {
    if (g.net > 0) {
      return 'Fuck me sideways. You won!'
    }
    return g.net ? 'Well, that shafted you.' : 'All that foreplay for a tie.'
  }
  return [
    'One ball. Zero fucking shame.',
    'My other ball went in the divorce.',
    'Keep your hands off my shaft.',
  ][v.round % 3]
}
function spots(add: (n: number) => void) {
  const grid = document.createElement('div')
  grid.className = 'rw-grid'
  const cells = Array.from({ length: 46 }, (_, n) => {
    const label = n < 37 ? String(n) : names[n - 37]
    const b = button(label, () => add(n))
    b.style.setProperty('--spot', String(n))
    b.className = n < 37 ? color(n) : 'outside'
    if (n === 42 || n === 43) {
      b.classList.add(label.toLowerCase())
    }
    const outside = n < 40 ? '2:1' : '1:1'
    b.title = `${label} · ${n < 37 ? '35:1' : outside}`
    b.setAttribute('aria-label', label)
    b.append(document.createElement('span'))
    return b
  })
  grid.append(cells[0])
  for (const row of [3, 2, 1]) {
    for (let i = 0; i < 36; i += 3) {
      grid.append(cells[row + i])
    }
  }
  grid.append(...cells.slice(37))
  return { grid, cells }
}
function displayBets(cells: HTMLButtonElement[], v: WheelView, g: Guest, ticket: Ticket) {
  for (const [n, b] of cells.entries()) {
    const amount = stake(ticket.filter(([spot]) => spot === n))
    b.dataset.amount = amount ? String(amount) : ''
    b.disabled = !!g.ticket.length || v.result >= 0 || !v.balance
    b.classList.toggle('winner', !v.spinning && !!pays(n, v.result) && v.result >= 0)
    const dots = v.guests.filter((other) => other.id !== g.id && other.ticket.some(([spot]) => spot === n))
    b.querySelector('span')?.replaceChildren(
      ...dots.map((other) => {
        const dot = document.createElement('i')
        dot.style.background = paints[other.chair]
        dot.title = `P${other.id} · ${stake(other.ticket.filter(([s]) => s === n))}`
        return dot
      })
    )
  }
}
function chairs(list: HTMLElement, v: WheelView, me: Guest) {
  list.replaceChildren(
    ...paints.map((paint, i) => {
      const b = document.createElement('div')
      const guest = v.guests.find((g) => g.chair === i)
      b.style.color = paint
      if (!guest) {
        b.textContent = `Open ${i + 1}`
        return b
      }
      const name = guest.id === me.id ? 'You' : `P${guest.id}`
      const value = stake(guest.ticket)
      const outcome = guest.net > 0 ? `+${guest.net}` : String(guest.net)
      const state = v.result >= 0 && !v.spinning ? outcome : `● ${value}`
      b.textContent = `${name}  ${value ? state : '…'}`
      return b
    })
  )
}
export function panel(scene: Phaser.Scene, send: (a: WheelAction) => void) {
  const d = document.createElement('dialog')
  d.className = 'roulette'
  d.setAttribute('aria-label', 'Balls Out Roulette')
  d.innerHTML = `<header><h1><em>Balls Out</em> Roulette</h1><strong></strong></header>
 <section><canvas></canvas><q></q></section>
 <main><div class="rw-call" role="status"></div><div class="rw-seats"></div>
 <div class="rw-odds">Number 35:1　★　Dozen 2:1　★　Outside 1:1</div>
 <footer></footer><small></small></main>`
  const canvas = d.querySelector('canvas') as HTMLCanvasElement
  const draw = artist(canvas)
  const footer = d.querySelector('footer') as HTMLElement
  const seats = d.querySelector('.rw-seats') as HTMLElement
  const info = d.querySelector('small') as HTMLElement
  const title = d.querySelector('.rw-call') as HTMLElement
  const cash = d.querySelector('strong') as HTMLElement
  const quote = d.querySelector('q') as HTMLElement
  let draft: Ticket = []
  let selected = 5
  let round = -1
  let last = ''
  let limit = 0
  let tick = -1
  const exit = button('Leave table', () => send('leave'))
  d.querySelector('header')?.append(exit)
  d.oncancel = (e) => {
    e.preventDefault()
    exit.click()
  }
  const { grid, cells } = spots((n) => {
    if (stake(draft) + selected <= limit && draft.length < 100) {
      draft.push([n, selected])
    }
  })
  footer.before(grid)
  const stack = chips.map((value) =>
    button(String(value), () => {
      selected = value
    })
  )
  const undo = button('Undo', () => draft.pop())
  const spin = button('Lock', () => {
    if (!limit) {
      send('refill')
      return
    }
    const ticket: Ticket = []
    for (const [n] of cells.entries()) {
      const amount = stake(draft.filter(([s]) => s === n))
      if (amount) {
        ticket.push([n, amount])
      }
    }
    if (ticket.length) {
      send({ round, ticket })
    }
  })
  spin.className = 'rw-lock'
  footer.append(...stack, undo, spin)
  function close() {
    if (!d.open) {
      return
    }
    d.close()
    d.remove()
    draft = []
    last = ''
    scene.tweens.killTweensOf(zoom)
  }
  const zoom = { value: 1 }
  function open(reduce: boolean) {
    document.body.append(d)
    d.showModal()
    zoom.value = reduce ? 1 : 0.6
    if (!reduce) {
      scene.tweens.add({ targets: zoom, value: 1, duration: 390, ease: 'Back.easeOut' })
    }
  }
  function update(v: WheelView, g: Guest, t: number, reduce: boolean) {
    if (!d.open) {
      open(reduce)
    }
    if (round !== v.round || v.result >= 0 || g.ticket.length) {
      draft = []
    }
    ;({ round } = v)
    limit = Math.min(v.balance, 100)
    const outcome = reduce ? 0 : g.net
    canvas.style.transform = `scale(${zoom.value})`
    draw(v, t, reduce, outcome)
    const beat = v.spinning ? Math.floor((v.remaining / 1000 - 4) ** 2) : -1
    if (beat !== tick) {
      tick = beat
      click(scene, beat < 0 ? 620 : 190)
    }
    const seconds = Math.ceil(v.remaining / 1000)
    const key = JSON.stringify([v.guests, v.result, v.balance, v.spinning, v.round, seconds, selected, draft])
    if (key === last) {
      return
    }
    last = key
    refresh(v, g, seconds)
  }
  function refresh(v: WheelView, g: Guest, seconds: number) {
    const locked = !!g.ticket.length || v.result >= 0
    const cost = stake(draft)
    if (!locked && selected > limit - cost && limit > cost) {
      selected = 1
    }
    cash.textContent = `◉ ${v.balance}`
    title.textContent = call(v, g) + (seconds && !v.spinning ? `　${seconds}s` : '')
    quote.textContent = banter(v, g)
    chairs(seats, v, g)
    displayBets(cells, v, g, g.ticket.length ? g.ticket : draft)
    actions(locked, cost)
    const recent = v.history.length ? `Last　${v.history.join(' · ')}` : 'Single zero'
    info.textContent = locked ? recent : `Tap to add chips · Max 100　/　${recent}`
  }
  function actions(locked: boolean, cost: number) {
    for (const [i, b] of stack.entries()) {
      b.disabled = locked || chips[i] > limit - cost
      b.setAttribute('aria-pressed', String(selected === chips[i]))
    }
    undo.disabled = !cost
    spin.disabled = locked || (!cost && limit > 0)
    const action = limit ? `Lock · ${cost}` : 'Refill'
    spin.textContent = locked ? 'Closed' : action
  }
  return { update, close }
}
function click(scene: Phaser.Scene, hz: number) {
  const { sound } = scene
  if (!('context' in sound) || sound.context.state !== 'running') {
    return
  }
  const ctx = sound.context
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.08, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.095)
  osc.frequency.value = hz
  osc.connect(gain).connect(sound.destination)
  osc.onended = () => {
    osc.disconnect()
    gain.disconnect()
  }
  osc.start()
  osc.stop(ctx.currentTime + 0.1)
}
