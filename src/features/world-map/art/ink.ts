// Each painter works in local street units. Keep outlines independent of device resolution.
export type Paint = string | CanvasGradient
export const ink = '#301f2a'
export const cream = '#fff0c4'
export const brass = '#f9b336'
export const shadow = '#301d3540'

export function tools(c: CanvasRenderingContext2D) {
  c.lineCap = 'round'
  c.lineJoin = 'round'
  function finish(p: Path2D, fill: Paint, stroke: Paint, width: number) {
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (stroke && width) {
      c.strokeStyle = stroke
      c.lineWidth = width
      c.stroke(p)
    }
  }
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    fill: Paint,
    stroke: Paint = ink,
    width = 1,
    r = 0
  ) {
    const p = new Path2D()
    p.roundRect(x, y, w, h, r)
    finish(p, fill, stroke, width)
  }
  function path(d: string, fill: Paint, stroke: Paint = ink, width = 1) {
    finish(new Path2D(d), fill, stroke, width)
  }
  function line(d: string, stroke: Paint = ink, width = 1) {
    path(d, '', stroke, width)
  }
  function oval(x: number, y: number, rx: number, ry: number, fill: Paint, stroke: Paint = ink, width = 1) {
    const p = new Path2D()
    p.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI)
    finish(p, fill, stroke, width)
  }
  function gradient(top: number, bottom: number, ...colors: string[]) {
    const g = c.createLinearGradient(0, top, 0, bottom)
    colors.forEach((v, i) => {
      g.addColorStop(i / (colors.length - 1), v)
    })
    return g
  }
  function metal(x: number, y: number, r: number) {
    const g = c.createRadialGradient(x - r * 0.39, y - r * 0.56, 0.2, x, y, r)
    ;['#fffbd5', '#ffca42', '#de7c12', '#7b380c'].forEach((v, i) => {
      g.addColorStop(i / 3, v)
    })
    oval(x, y, r, r, g, ink, 1.3)
    oval(x - r * 0.35, y - r * 0.5, r * 0.14, r * 0.1, '#fff', '')
  }
  function text(label: string, x: number, y: number, size: number, color: Paint, font = 'sans-serif') {
    c.font = `900 ${size}px ${font}`
    c.textAlign = 'center'
    c.fillStyle = color
    c.fillText(label, x, y)
  }
  function local(x: number, y: number, draw: () => void) {
    c.save()
    c.translate(x, y)
    draw()
    c.restore()
  }
  return { box, path, line, oval, gradient, metal, text, local, c }
}
export type Pen = ReturnType<typeof tools>
