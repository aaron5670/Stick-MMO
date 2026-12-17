import sheet from './jackpot.png?url'

const sparks = new Image()
sparks.src = sheet

// The burst is centred thirty pixels above PixelFX's ground pivot.
function burst(c: CanvasRenderingContext2D, age: number, x: number, y: number, scale: number) {
  const frame = Math.floor(age * 30)
  if (frame < 0 || frame >= 42 || !sparks.naturalWidth) {
    return
  }
  c.drawImage(
    sparks,
    (frame % 7) * 112,
    Math.floor(frame / 7) * 108,
    112,
    108,
    x - 56 * scale,
    y - 64 * scale,
    112 * scale,
    108 * scale
  )
}

function slip(c: CanvasRenderingContext2D, age: number, index: number) {
  if (age < 0 || age >= 1) {
    return
  }
  const angle = age * 6 + index
  c.save()
  c.translate(1507 - (52 + index * 15) * age + Math.sin(angle) * age * 21, 697 + age * (258 * age - 128))
  c.rotate(Math.sin(angle) * 0.45 - 0.18)
  c.scale(1, 0.64 + Math.sin(angle * 2) * 0.34)
  c.globalAlpha = Math.min(1, age * 16, (1 - age) * 8)
  c.fillStyle = '#ffefc3'
  c.strokeStyle = '#4b261d'
  c.lineWidth = 2
  c.fillRect(-18, -11, 36, 22)
  c.strokeRect(-18, -11, 36, 22)
  c.fillStyle = '#401624'
  c.font = '900 14px Georgia, serif'
  c.textAlign = 'center'
  c.fillText('IOU', 0, 5)
  c.restore()
}

export function jackpot(c: CanvasRenderingContext2D, seconds: number) {
  const show = seconds % 8
  c.save()
  c.imageSmoothingEnabled = false
  burst(c, show - 0.25, 1122, 553, 0.88)
  burst(c, show - 0.52, 1188, 570, 0.88)
  burst(c, show - 0.79, 1256, 590, 0.88)
  burst(c, show - 1.08, 1335, 632, 0.9)
  burst(c, show - 1.35, 1411, 655, 0.9)
  burst(c, show - 1.62, 1507, 697, 1.9)
  for (let i = 0; i < 6; i += 1) {
    slip(c, show - 1.63 - i * 0.15, i)
  }
  const curse = show - 4.9
  if (curse >= 0 && curse < 1.6) {
    c.globalAlpha = Math.sin((curse * Math.PI) / 1.6)
    c.fillStyle = '#ff260d'
    c.shadowColor = '#ff2300'
    c.shadowBlur = 14
    c.beginPath()
    c.ellipse(308, 497, 14, 5, 0.45, 0, Math.PI * 2)
    c.moveTo(353, 495)
    c.ellipse(353, 495, 8, 4, -0.86, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
  burst(c, curse + 0.12, 342, 570, 1.2)
  burst(c, curse - 0.75, 433, 626, 0.78)
}
