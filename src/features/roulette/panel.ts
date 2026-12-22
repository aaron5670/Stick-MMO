import type Phaser from 'phaser'
import type { Ticket, WheelAction, WheelView } from '../../core/city/roulette.ts'
import { chips, color, rail, stake } from '../../core/city/roulette.ts'
import { board, paints } from './board.ts'
import { artist } from './wheel.ts'

type Guest = WheelView['guests'][number]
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
  if (v.guests.length === 1) {
    return 'Place your bets'
  }
  if (g.ready) {
    return (
      'Waiting for ' +
      v.guests
        .filter((p) => !p.ready)
        .map((p) => `P${p.id}`)
        .join(', ')
    )
  }
  return `${v.guests.filter((p) => p.ready).length} / ${v.guests.length} ready`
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
function state(v: WheelView, player: Guest, amount: number) {
  if (v.result >= 0) {
    if (!amount) {
      return 'Watching'
    }
    const net = player.net > 0 ? `+${player.net}` : String(player.net)
    return v.spinning ? `Bet ${amount}` : `Net ${net}`
  }
  if (player.ready) {
    return amount ? `✓ Ready ${amount}` : '✓ Sitting out'
  }
  return amount ? `Bet · ${amount}` : 'Betting'
}
function chairs(list: HTMLElement, v: WheelView, me: Guest, cost: number) {
  list.replaceChildren(
    ...rail.map((_, i) => {
      const b = document.createElement('div')
      const guest = v.guests.find((g) => g.chair === i)
      if (!guest) {
        b.textContent = 'Open seat'
        return b
      }
      const mine = guest.id === me.id
      b.style.color = paints[i]
      b.classList.toggle('mine', mine)
      const name = document.createElement('b')
      name.textContent = guest.id ? `${mine ? 'You · ' : ''}P${guest.id}` : 'You'
      b.append(name, state(v, guest, mine ? cost : stake(guest.ticket)))
      return b
    })
  )
}
export function panel(scene: Phaser.Scene, send: (a: WheelAction) => void) {
  const d = document.createElement('dialog')
  d.className = 'roulette'
  d.setAttribute('aria-label', 'Balls Out Roulette')
  d.innerHTML = `<header><h1><em>Balls Out</em> Roulette</h1><strong></strong></header>
 <section><canvas></canvas><div><q></q><small></small></div></section>
 <main><div class="rw-round"><div class="rw-call" role="status"></div><time></time></div>
 <div class="rw-seats"></div>
 <div class="rw-odds"></div>
 <footer></footer><div class="rw-info"></div></main>`
  const canvas = d.querySelector('canvas') as HTMLCanvasElement
  const draw = artist(canvas)
  const footer = d.querySelector('footer') as HTMLElement
  const seats = d.querySelector('.rw-seats') as HTMLElement
  const info = d.querySelector('.rw-info') as HTMLElement
  const recent = d.querySelector('small') as HTMLElement
  const timer = d.querySelector('time') as HTMLElement
  const odds = d.querySelector('.rw-odds') as HTMLElement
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
  function submit(ready: boolean) {
    const totals = new Map<number, number>()
    for (const [spot, amount] of draft) {
      totals.set(spot, (totals.get(spot) ?? 0) + amount)
    }
    send({ round, ticket: [...totals], ready })
  }
  const { grid, display } = board((n) => {
    if (stake(draft) + selected <= limit && draft.length < 100) {
      draft.push([n, selected])
      submit(false)
      click(scene, 410)
    }
  }, odds)
  footer.before(grid)
  const stack = chips.map((value) =>
    button(String(value), () => {
      selected = value
    })
  )
  const undo = button('Undo', () => {
    draft.pop()
    submit(false)
  })
  const spin = button('Ready', () => {
    if (limit) {
      submit(true)
    } else {
      send('refill')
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
    if (round !== v.round || v.result >= 0 || g.ready) {
      draft = []
    }
    ;({ round } = v)
    limit = Math.min(v.balance + stake(g.ticket), 100)
    const outcome = reduce ? 0 : g.net
    canvas.style.transform = `scale(${zoom.value})`
    draw(v, t, reduce, outcome)
    const beat = v.spinning ? Math.floor((v.remaining / 1000 - 4) ** 2) : -1
    if (beat !== tick) {
      tick = beat
      click(scene, beat < 0 ? 620 : 190)
    }
    updateClock(v)
    const key = JSON.stringify([v.guests, v.result, v.balance, v.spinning, v.round, selected, draft])
    if (key === last) {
      return
    }
    last = key
    refresh(v, g)
  }
  function updateClock(v: WheelView) {
    const seconds = Math.ceil(v.remaining / 1000)
    const timed = v.result < 0 && seconds > 0
    const clock = timed ? `Spin in ${seconds}s` : `${v.guests.length}/${rail.length} seated`
    if (timer.textContent !== clock) {
      timer.textContent = clock
      timer.classList.toggle('urgent', timed && seconds <= 5)
    }
  }
  function refresh(v: WheelView, g: Guest) {
    const locked = g.ready || v.result >= 0
    const ticket = locked ? g.ticket : draft
    const cost = stake(ticket)
    const multi = v.guests.length > 1
    if (!locked && selected > limit - cost && limit > cost) {
      selected = 1
    }
    d.style.setProperty('--player', paints[g.chair])
    cash.textContent = `◉ ${v.balance}`
    title.textContent = call(v, g)
    quote.textContent = banter(v, g)
    chairs(seats, v, g, cost)
    display(v, g.chair, ticket, locked || cost >= limit)
    actions(locked, cost, multi, g.ready && v.result < 0)
    recent.textContent = v.history.length
      ? `Last · ${v.history.join(' · ')}`
      : 'Hold & slide to aim · Max 100'
    info.textContent = guidance(v, g)
  }
  function actions(locked: boolean, cost: number, multi: boolean, waiting: boolean) {
    for (const [i, b] of stack.entries()) {
      b.disabled = locked || chips[i] > limit - cost
      b.setAttribute('aria-pressed', String(selected === chips[i]))
      b.setAttribute('aria-label', `Chip ${chips[i]}`)
    }
    undo.disabled = locked || !cost
    spin.disabled = locked || !(multi || cost || !limit)
    const action = multi ? 'Ready' : 'Spin'
    spin.textContent = cost ? `${action} · ${cost}` : 'Spin'
    if (!cost && multi) {
      spin.textContent = 'Sit out'
    }
    if (locked) {
      spin.textContent = waiting ? '✓ Ready' : 'Closed'
    } else if (!limit) {
      spin.textContent = 'Refill'
    }
  }
  return { update, close }
}
function guidance(v: WheelView, g: Guest) {
  if (v.result >= 0) {
    return g.ticket.length ? 'Bets closed · Next round after payout' : 'Watching · Bet next round'
  }
  if (v.guests.length === 1) {
    return 'Tap to bet · Undo to remove the last chip'
  }
  return g.ready ? 'Locked · Spin when all ready or time runs out' : 'Auto-spin at 0s · Ready locks your bet'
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
