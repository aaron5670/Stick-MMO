const radius = 36
const quarter = (Math.PI * radius) / 2
// Straightaways meet tangential quarter circles. Distance drives both position and wheel spin.
export function circuit(left: number, top: number, right: number, bottom: number) {
  const width = right - left - 2 * radius
  const height = bottom - top - 2 * radius
  const length = 2 * (width + height) + 4 * quarter
  const corners = [
    [right - radius, top + radius],
    [right - radius, bottom - radius],
    [left + radius, bottom - radius],
    [left + radius, top + radius],
  ]
  return (fraction: number) => {
    let d = (fraction % 1) * length
    for (let i = 0; i < 4; i += 1) {
      const straight = i % 2 ? height : width
      if (d <= straight + quarter) {
        const a = (i * Math.PI) / 2 + Math.max(0, d - straight) / radius
        const u = Math.min(0, d - straight)
        const [x, y] = corners[i]
        return {
          x: x + radius * Math.sin(a) + u * Math.cos(a),
          y: y - radius * Math.cos(a) + u * Math.sin(a),
          a,
        }
      }
      d -= straight + quarter
    }
    throw new Error('Invalid street position')
  }
}
