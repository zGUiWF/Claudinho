export type WidgetPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

export type Plan = 'pro' | 'max5' | 'max20'

export type MascotState = 'sleeping' | 'watching' | 'working' | 'alert' | 'critical'

export type Settings = {
  widgetPosition: WidgetPosition
  customPosition: { x: number; y: number } | null
  mascotEnabled: boolean
  plan: Plan
}

export const TOKEN_LIMITS_5H: Record<Plan, number> = {
  pro:   44_000,
  max5:  88_000,
  max20: 220_000,
}

export type UsageData =
  | {
      ok: true
      active: {
        totalTokens: number
        costUSD: number
        startTime: string
        endTime: string
        isActive: boolean
      } | null
      last7: Array<{ date: string; totalTokens: number; costUSD: number }>
      totalCost7d: number
      totalTokens7d: number
      anthropic: { fiveHourPct: number | null; sevenDayPct: number | null } | null
      fetchedAt: string
    }
  | { ok: false; error: string }

declare global {
  interface Window {
    api: {
      getUsage:  () => Promise<UsageData>
      onRefresh: (cb: () => void) => () => void
      settings: {
        get:      () => Promise<Settings>
        onChange: (cb: (settings: Settings) => void) => () => void
      }
    }
  }
}
