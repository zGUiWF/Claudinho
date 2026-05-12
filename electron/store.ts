import Store from 'electron-store'

export type WidgetPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

export type Plan = 'pro' | 'max5' | 'max20'

export const TOKEN_LIMITS_5H: Record<Plan, number> = {
  pro:   44_000,
  max5:  88_000,
  max20: 220_000,
}

export type Settings = {
  widgetPosition: WidgetPosition
  customPosition: { x: number; y: number } | null
  mascotEnabled: boolean
  plan: Plan
}

export const store = new Store<Settings>({
  defaults: {
    widgetPosition: 'bottom-right',
    customPosition: null,
    mascotEnabled: false,
    plan: 'max20',
  },
})
