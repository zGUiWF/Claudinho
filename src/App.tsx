import { useEffect, useState } from 'react'
import type { Settings, UsageData } from './types'
import { TOKEN_LIMITS_5H } from './types'
import { Mascot } from './components/Mascot'
import { deriveMascotState } from './lib/mascotState'

const REFRESH_MS = 60_000
const CELLS = 12

export default function App() {
  const [data, setData] = useState<UsageData | null>(null)
  const [settings, setSettings] = useState<Settings | null>(null)

  const load = async () => setData(await window.api.getUsage())

  useEffect(() => {
    load()
    const id = setInterval(load, REFRESH_MS)
    const offRefresh = window.api.onRefresh(load)
    return () => {
      clearInterval(id)
      offRefresh()
    }
  }, [])

  useEffect(() => {
    window.api.settings.get().then(setSettings)
    return window.api.settings.onChange(setSettings)
  }, [])

  const limit = settings ? TOKEN_LIMITS_5H[settings.plan] : TOKEN_LIMITS_5H.max20
  const a = data && data.ok ? data.active : null
  const fallbackPct5h = a ? (a.totalTokens / limit) * 100 : 0
  const pct5h = (data && data.ok ? data.anthropic?.fiveHourPct : null) ?? fallbackPct5h
  const mascotState = deriveMascotState(pct5h, !!a)

  return (
    <div className="widget">
      <div className="rows">
        {renderContent(data, pct5h)}
      </div>
      {settings?.mascotEnabled && <Mascot state={mascotState} />}
    </div>
  )
}

function renderContent(data: UsageData | null, pct5h: number) {
  if (!data)       return <div className="muted">carregando…</div>
  if (!data.ok)    return <div className="error">erro: {data.error}</div>

  const pct7d = data.anthropic?.sevenDayPct ?? null
  const max7d = Math.max(...data.last7.map((d) => d.totalTokens), 1)

  return (
    <>
      <Row
        label="5h"
        cells={pctCells(pct5h)}
        right={`${pct5h.toFixed(0)}%`}
      />
      <Row
        label="7d"
        cells={pct7d != null ? pctCells(pct7d) : dailyCells(data.last7, max7d)}
        right={pct7d != null ? `${pct7d.toFixed(0)}%` : formatTokens(data.totalTokens7d)}
      />
    </>
  )
}

function Row({ label, cells, right }: {
  label: string
  cells: Array<'on' | 'off' | 'warn'>
  right: string
}) {
  return (
    <div className="row">
      <span className="label">{label}</span>
      <div className="bar">
        {cells.map((c, i) => <span key={i} className={`cell ${c}`} />)}
      </div>
      <span className="value">{right}</span>
    </div>
  )
}

function pctCells(pct: number): Array<'on' | 'off' | 'warn'> {
  const filled = Math.min(CELLS, Math.round((pct / 100) * CELLS))
  return Array.from({ length: CELLS }, (_, i) => {
    if (i >= filled) return 'off'
    return pct >= 85 ? 'warn' : 'on'
  })
}

function dailyCells(
  days: Array<{ totalTokens: number }>,
  max: number,
): Array<'on' | 'off' | 'warn'> {
  const out: Array<'on' | 'off' | 'warn'> = Array(CELLS).fill('off')
  days.slice(0, 7).forEach((d, i) => {
    const ratio = d.totalTokens / max
    out[i] = ratio >= 0.8 ? 'warn' : ratio > 0.05 ? 'on' : 'off'
  })
  return out
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000)     return `${(n / 1_000).toFixed(0)}k`
  return String(n)
}
