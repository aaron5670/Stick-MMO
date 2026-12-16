import type { Activity } from '../../core/city/activities.ts'

// Share the figure's existing arm lift. Keep walking companions facing
// their direction of travel except for a brief acknowledgement.
export function gestureFor(g: { scaleX: number }, activity?: Activity) {
  if (!activity || activity.kind === 'walkTogether') {
    return 0
  }
  const { kind, facing, turn } = activity
  g.scaleX = kind === 'wait' && turn > 0.72 ? -facing : facing
  const t = Math.min(1, Math.max(0, turn))
  const lift = Math.sin(t * Math.PI)
  switch (kind) {
    case 'talk':
      return lift * (0.82 - 0.18 * Math.cos(t * Math.PI * 6))
    case 'acknowledge':
      return lift * 0.68
    case 'browse':
      return lift * 0.48
    case 'inspect':
      return lift * 0.34
    case 'watch':
      return lift * 0.23
    default:
      return 0
  }
}
