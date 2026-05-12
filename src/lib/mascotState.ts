import type { MascotState } from '../types'

export function deriveMascotState(pct: number, hasActive: boolean): MascotState {
  if (!hasActive) return 'sleeping'
  if (pct < 50) return 'watching'
  if (pct < 85) return 'working'
  if (pct < 95) return 'alert'
  return 'critical'
}
