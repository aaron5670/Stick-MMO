import type { Ticket, WheelView } from '../../core/city/roulette.ts'
import { color, firstInside, groups, inside, pays } from '../../core/city/roulette.ts'

export const paints = ['#62f5ff', '#ff86c1', '#c4ff54', '#ffb248']
const names = ['1st 12', '2nd 12', '3rd 12', ...groups]
const hint = 'Center 35:1　·　Edge 17:1　·　Corner 8:1'

function position(n: number) {
  return { x: Math.ceil(n / 3) + 1, y: 3 - ((n - 1) % 3) }
}

function layout(spot: number) {
  if (spot === 0) {
    return { x: 1, y: 1, width: 1, height: 3, label: '0', style: 'green', odds: 35 }
  }
  if (spot < 37) {
    return { ...position(spot), width: 1, height: 1, label: String(spot), style: color(spot), odds: 35 }
  }
  if (spot < firstInside) {
    const dozen = spot < 40
    const width = dozen ? 4 : 2
    const x = 2 + (spot - (dozen ? 37 : 40)) * width
    const label = names[spot - 37]
    const style = spot === 42 || spot === 43 ? `outside ${label.toLowerCase()}` : 'outside'
    return { x, y: dozen ? 4 : 5, width, height: 1, label, style, odds: dozen ? 2 : 1 }
  }
  return intersection(inside[spot - firstInside])
}

function intersection(numbers: number[]) {
  if (numbers.length === 4 && numbers[0] === 0) {
    return { x: 1, y: 4, width: 1, height: 2, label: '0–3', style: 'outside', odds: 8 }
  }
  // Center an overlapping target on the shared line or vertex.
  const corner = numbers.length === 4
  const n = Math.max(...numbers)
  const { x, y } = position(n)
  const across = corner || n - numbers[0] === 3 || numbers[0] === 0
  return {
    x: across ? x - 1 : x,
    y,
    width: across ? 2 : 1,
    height: corner || !across ? 2 : 1,
    label: '',
    style: corner ? 'corner' : 'split',
    odds: corner ? 8 : 17,
  }
}

function createCell(spot: number) {
  const b = document.createElement('button')
  b.dataset.spot = String(spot)
  const { x, y, width, height, label, style, odds } = layout(spot)
  const numbers = inside[spot - firstInside]
  const kind = numbers?.length === 4 ? 'Corner' : 'Split'
  const description = numbers ? `${kind} ${numbers.join(' + ')}` : label
  b.textContent = label
  b.className = style
  b.style.setProperty('--x', String(x))
  b.style.setProperty('--y', String(y))
  b.style.setProperty('--w', String(width))
  b.style.setProperty('--h', String(height))
  b.setAttribute('aria-label', description)
  b.dataset.label = `${description} · ${odds}:1`
  b.append(document.createElement('span'))
  return b
}

function stack(cell: HTMLButtonElement, amounts: Map<number, number>, chair: number) {
  const holder = cell.querySelector('span') as HTMLElement
  const signature = JSON.stringify([...amounts])
  if (holder.dataset.stack === signature) {
    return
  }
  holder.dataset.stack = signature
  holder.replaceChildren()
  const main = amounts.has(chair) ? chair : amounts.keys().next().value
  for (const [seat, amount] of amounts) {
    const chip = document.createElement('i')
    chip.style.backgroundColor = paints[seat]
    if (seat === main) {
      chip.textContent = String(amount)
      holder.prepend(chip)
    } else {
      holder.append(chip)
    }
  }
}

function groupBets(v: WheelView, me: number, ticket: Ticket) {
  const bets = new Map<number, Map<number, number>>()
  for (const guest of v.guests) {
    for (const [spot, amount] of guest.chair === me ? ticket : guest.ticket) {
      const chips = bets.get(spot) ?? new Map<number, number>()
      chips.set(guest.chair, (chips.get(guest.chair) ?? 0) + amount)
      bets.set(spot, chips)
    }
  }
  return bets
}

export function board(add: (spot: number) => void, preview: HTMLElement) {
  const grid = document.createElement('div')
  grid.className = 'rw-grid'
  const cells = Array.from({ length: firstInside + inside.length }, (_, i) => createCell(i))
  grid.append(...cells)
  let hovered = -1
  let latest = -1
  let dragging = -1
  function highlight(spot: number) {
    if (hovered === spot) {
      return
    }
    for (const n of inside[hovered - firstInside] ?? [hovered]) {
      cells[n]?.classList.remove('aim')
    }
    hovered = spot
    for (const n of inside[spot - firstInside] ?? [spot]) {
      cells[n]?.classList.add('aim')
    }
    preview.textContent = (cells[spot] ?? cells[latest])?.dataset.label ?? hint
  }
  function target(e: PointerEvent) {
    const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('button')
    return b && grid.contains(b) && !b.disabled ? Number(b.dataset.spot) : -1
  }
  grid.onpointerdown = (e) => {
    if (e.isPrimary && e.button === 0 && target(e) >= 0) {
      dragging = e.pointerId
      grid.setPointerCapture(dragging)
      highlight(target(e))
    }
  }
  grid.onpointermove = (e) => {
    if (e.isPrimary) {
      highlight(target(e))
    }
  }
  grid.onpointerup = (e) => {
    if (dragging !== e.pointerId) {
      return
    }
    dragging = -1
    const n = target(e)
    if (n >= 0) {
      add(n)
    }
    highlight(-1)
  }
  grid.onpointercancel = () => {
    dragging = -1
    highlight(-1)
  }
  grid.onpointerleave = () => highlight(-1)
  for (const [n, b] of cells.entries()) {
    b.onfocus = () => {
      if (b.matches(':focus-visible')) {
        highlight(n)
      }
    }
    b.onblur = () => highlight(-1)
    b.onclick = (event) => {
      if (!event.detail) {
        add(n)
      }
    }
  }

  function display(v: WheelView, me: number, ticket: Ticket, disabled: boolean) {
    const bets = groupBets(v, me, ticket)
    latest = ticket.at(-1)?.[0] ?? -1
    if (disabled) {
      dragging = -1
      highlight(-1)
    }
    if (hovered < 0) {
      preview.textContent = cells[latest]?.dataset.label ?? hint
    }
    for (const [n, b] of cells.entries()) {
      b.disabled = disabled
      const amounts = bets.get(n)
      if (amounts || b.querySelector('i')) {
        stack(b, amounts ?? new Map(), me)
      }
      const wins = v.result >= 0 && !v.spinning && pays(n, v.result) > 0
      b.classList.toggle('winner', wins && (n < firstInside || !!amounts))
    }
  }
  return { grid, display }
}
