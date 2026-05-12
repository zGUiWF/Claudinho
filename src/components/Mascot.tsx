import type { MascotState } from '../types'
import './Mascot.css'

const EMOJI: Record<MascotState, string> = {
  sleeping: '💤',
  watching: '🔎',
  working:  '🤖',
  alert:    '⚠️',
  critical: '☕',
}

export function Mascot({ state }: { state: MascotState }) {
  return (
    <div className={`mascot mascot-state-${state}`} aria-hidden="true">
      {EMOJI[state]}
    </div>
  )
}
