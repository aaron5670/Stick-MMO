import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'

const delayed = new Set()

// Keep the socket ordered. Hold four updates, then deliver all five together.
export function interceptMovement(page) {
  return page.routeWebSocket('**/*', (socket) => {
    const queue = []
    socket.connectToServer().onMessage((message) => {
      if (delayed.has(page)) {
        if (queue.length < 4) {
          queue.push(message)
          return
        }
        delayed.delete(page)
        for (const update of queue) {
          socket.send(update)
        }
        queue.length = 0
      }
      socket.send(message)
    })
  })
}

export async function recordMovement(desktop, phone) {
  // Both clients experience the same gap. Watch the moving player's camera
  // and the stationary observer's mint ring, then swap roles.
  async function walkThroughGap() {
    await wait(200)
    delayed.add(desktop)
    delayed.add(phone)
    await wait(550)
    assert.equal(delayed.size, 0, 'Both clients must receive the buffered updates')
  }
  await wait(800)
  const session = await phone.context().newCDPSession(phone)
  const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const centre = { id: 1, x: 90, y: 686 }
  await touch('touchStart', centre)
  await touch('touchMove', { ...centre, y: centre.y + 40 })
  await walkThroughGap()
  await touch('touchMove', centre)
  await wait(400)
  await touch('touchMove', { ...centre, y: centre.y - 40 })
  await wait(750)
  await touch('touchEnd')
  await session.detach()
  await wait(800)
  await desktop.keyboard.down('w')
  await walkThroughGap()
  await desktop.keyboard.up('w')
  await wait(400)
  await desktop.keyboard.down('s')
  await wait(750)
  await desktop.keyboard.up('s')
  await wait(1000)
}
