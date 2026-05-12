import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

export type AnthropicUsage = {
  fiveHourPct: number | null
  sevenDayPct: number | null
} | null

async function readToken(): Promise<string | null> {
  try {
    const p   = path.join(os.homedir(), '.claude', '.credentials.json')
    const raw = await fs.readFile(p, 'utf8')
    return JSON.parse(raw)?.claudeAiOauth?.accessToken ?? null
  } catch {
    return null
  }
}

export async function fetchAnthropicUsage(): Promise<AnthropicUsage> {
  const token = await readToken()
  if (!token) return null
  try {
    const res = await fetch('https://api.anthropic.com/api/oauth/usage', {
      headers: {
        'Authorization':  `Bearer ${token}`,
        'anthropic-beta': 'oauth-2025-04-20',
      },
    })
    if (!res.ok) return null
    const data: any = await res.json()
    const five  = data?.five_hour ?? data?.fiveHour ?? null
    const seven = data?.seven_day ?? data?.sevenDay ?? null
    return {
      fiveHourPct:  typeof five?.utilization  === 'number' ? five.utilization  : null,
      sevenDayPct:  typeof seven?.utilization === 'number' ? seven.utilization : null,
    }
  } catch {
    return null
  }
}
