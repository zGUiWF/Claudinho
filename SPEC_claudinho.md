# SPEC — Claudinho (v2)

> ⚠️ **Importante pra quem implementa:** Esta spec descreve um widget **sempre visível**, ancorado a um canto da tela. **Não** é um popover que abre ao clicar num ícone de tray. Não existe comportamento de show/hide. A janela é criada na inicialização, posiciona-se sozinha num dos quatro cantos da área de trabalho, e fica lá até o usuário sair do app via menu de contexto (botão direito sobre o próprio widget).

---

## 1. Objetivo

Construir um app chamado **Claudinho** que:

1. Mostra **sempre visível** o consumo do Claude Code da janela de cobrança ativa (5h) e os últimos 7 dias.
2. Lê os dados localmente dos arquivos `~/.claude/projects/**/*.jsonl` via biblioteca `ccusage`.
3. É uma janela frameless, transparente, sem foco, ancorada num dos quatro cantos da work area (default: bottom-right).
4. **Não aparece na barra de tarefas** do Windows (sem botão na taskbar, sem ícone no tray).
5. Auto-refresh a cada 60 segundos.
6. Tem mascote emoji opcional (opt-in) que reage ao nível de uso.
7. Menu de contexto via clique direito **no próprio widget**: posição da janela, mostrar mascote, iniciar com Windows, atualizar agora, sair.
8. Pode ser instalado via `.exe` (NSIS) gerado por `electron-builder`.
9. Build e release publicados automaticamente via GitHub Actions ao criar tag `v*`.

Plataforma alvo do v1.0: **Windows 10/11**.

---

## 2. Stack

- **Electron 33+** — janela frameless always-on-top
- **Vite + React 19 + TypeScript** — renderer
- **electron-vite** — bundler unificado (main, preload, renderer)
- **ccusage** — leitura dos dados de uso
- **electron-store** — persistência de settings
- **electron-builder** — empacotamento NSIS

---

## 3. Estrutura de pastas

```
claudinho/
├── .github/
│   └── workflows/
│       └── release.yml
├── assets/
│   └── icon.ico              # ícone do .exe (instalador)
├── electron/
│   ├── main.ts               # processo principal
│   ├── preload.ts            # ponte main <-> renderer
│   └── store.ts              # wrapper do electron-store
├── src/
│   ├── components/
│   │   ├── Mascot.tsx
│   │   └── Mascot.css
│   ├── lib/
│   │   └── mascotState.ts    # derivação pura do estado do mascote
│   ├── App.tsx
│   ├── main.tsx
│   ├── types.ts
│   └── index.css
├── index.html
├── electron.vite.config.ts
├── tsconfig.json
├── tsconfig.node.json
├── package.json
├── .gitignore
├── LICENSE
└── README.md
```

---

## 4. package.json

```json
{
  "name": "claudinho",
  "version": "1.0.0",
  "description": "Always-visible Windows widget showing your Claude Code usage in real time.",
  "main": "out/main/main.js",
  "author": "Guilherme Winck Ferrari",
  "license": "MIT",
  "private": false,
  "scripts": {
    "dev": "electron-vite dev",
    "build": "electron-vite build",
    "preview": "electron-vite preview",
    "dist": "electron-vite build && electron-builder --win",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "ccusage": "^18.0.0",
    "electron-store": "^10.0.0"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.3.0",
    "electron": "^33.0.0",
    "electron-builder": "^25.0.0",
    "electron-vite": "^2.3.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "typescript": "^5.6.0",
    "vite": "^5.4.0"
  },
  "build": {
    "appId": "com.zguiwf.claudinho",
    "productName": "Claudinho",
    "asar": true,
    "asarUnpack": ["**/node_modules/ccusage/**"],
    "directories": {
      "output": "release"
    },
    "files": [
      "out/**",
      "assets/**"
    ],
    "win": {
      "target": ["nsis"],
      "icon": "assets/icon.ico"
    },
    "nsis": {
      "oneClick": false,
      "perMachine": false,
      "allowToChangeInstallationDirectory": true,
      "createDesktopShortcut": true,
      "createStartMenuShortcut": true,
      "shortcutName": "Claudinho"
    }
  }
}
```

> `asarUnpack` do `ccusage` é obrigatório — a lib precisa ler arquivos do disco em runtime.

---

## 5. electron.vite.config.ts

```ts
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

export default defineConfig({
  main: {
    build: {
      lib: { entry: resolve(__dirname, 'electron/main.ts') },
      outDir: 'out/main',
      rollupOptions: {
        external: ['ccusage', 'ccusage/data-loader', 'electron-store'],
      },
    },
  },
  preload: {
    build: {
      lib: { entry: resolve(__dirname, 'electron/preload.ts') },
      outDir: 'out/preload',
    },
  },
  renderer: {
    root: '.',
    plugins: [react()],
    build: {
      outDir: 'out/renderer',
      rollupOptions: {
        input: resolve(__dirname, 'index.html'),
      },
    },
  },
})
```

---

## 6. tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "jsx": "react-jsx",
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"]
  },
  "include": ["src", "electron"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

## tsconfig.node.json

```json
{
  "compilerOptions": {
    "composite": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["electron.vite.config.ts"]
}
```

---

## 7. electron/store.ts

```ts
import Store from 'electron-store'

export type WidgetPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

export type Settings = {
  widgetPosition: WidgetPosition
  mascotEnabled: boolean
}

export const store = new Store<Settings>({
  defaults: {
    widgetPosition: 'bottom-right',
    mascotEnabled: false,
  },
})
```

---

## 8. electron/main.ts

```ts
import { app, BrowserWindow, Menu, ipcMain, screen } from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { store, type Settings, type WidgetPosition } from './store'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const WIDGET_WIDTH = 360
const WIDGET_HEIGHT = 70
const MARGIN = 8

let win: BrowserWindow | null = null

function computePosition(pos: WidgetPosition) {
  const display = screen.getPrimaryDisplay()
  const { x, y, width, height } = display.workArea
  switch (pos) {
    case 'top-left':     return { x: x + MARGIN,                                  y: y + MARGIN }
    case 'top-right':    return { x: x + width - WIDGET_WIDTH - MARGIN,           y: y + MARGIN }
    case 'bottom-left':  return { x: x + MARGIN,                                  y: y + height - WIDGET_HEIGHT - MARGIN }
    case 'bottom-right': return { x: x + width - WIDGET_WIDTH - MARGIN,           y: y + height - WIDGET_HEIGHT - MARGIN }
  }
}

function applyPosition(pos: WidgetPosition) {
  if (!win) return
  const { x, y } = computePosition(pos)
  win.setPosition(Math.round(x), Math.round(y), false)
}

function createWidget() {
  win = new BrowserWindow({
    width: WIDGET_WIDTH,
    height: WIDGET_HEIGHT,
    frame: false,
    resizable: false,
    movable: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,    // não aparece na taskbar do Windows
    focusable: false,     // não rouba foco da janela ativa
    show: false,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  // mantém sempre acima até de janelas fullscreen quando possível
  win.setAlwaysOnTop(true, 'screen-saver')

  applyPosition(store.store.widgetPosition)

  if (process.env.ELECTRON_RENDERER_URL) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    win.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  win.once('ready-to-show', () => win?.showInactive())

  // menu de contexto via clique direito no widget
  win.webContents.on('context-menu', () => {
    buildContextMenu().popup({ window: win! })
  })
}

function buildContextMenu(): Menu {
  const settings = store.store

  const positionItem = (label: string, value: WidgetPosition) => ({
    label,
    type: 'radio' as const,
    checked: settings.widgetPosition === value,
    click: () => {
      ;(store as any).set('widgetPosition', value)
      applyPosition(value)
      win?.webContents.send('settings:changed', store.store)
    },
  })

  return Menu.buildFromTemplate([
    { label: 'Atualizar agora', click: () => win?.webContents.send('refresh') },
    { type: 'separator' },
    {
      label: 'Posição do widget',
      submenu: [
        positionItem('Superior esquerdo', 'top-left'),
        positionItem('Superior direito',  'top-right'),
        positionItem('Inferior esquerdo', 'bottom-left'),
        positionItem('Inferior direito',  'bottom-right'),
      ],
    },
    {
      label: 'Mostrar mascote',
      type: 'checkbox',
      checked: settings.mascotEnabled,
      click: (item) => {
        ;(store as any).set('mascotEnabled', item.checked)
        win?.webContents.send('settings:changed', store.store)
      },
    },
    { type: 'separator' },
    {
      label: 'Iniciar com Windows',
      type: 'checkbox',
      checked: app.getLoginItemSettings().openAtLogin,
      click: (item) => app.setLoginItemSettings({ openAtLogin: item.checked }),
    },
    { type: 'separator' },
    { label: 'Sair do Claudinho', click: () => app.quit() },
  ])
}

app.whenReady().then(() => {
  // single instance — segundo launch só foca o widget existente
  const gotLock = app.requestSingleInstanceLock()
  if (!gotLock) {
    app.quit()
    return
  }

  createWidget()
})

// previne quit quando a janela fecha (embora ela nunca deva fechar sozinha)
app.on('window-all-closed', (e: Electron.Event) => e.preventDefault())

// IPC: renderer pede dados de uso
ipcMain.handle('usage:get', async () => {
  try {
    const { loadSessionBlockData, loadDailyUsageData } = await import('ccusage/data-loader')
    const [blocks, daily] = await Promise.all([
      loadSessionBlockData(),
      loadDailyUsageData(),
    ])
    const active = blocks.find((b: any) => b.isActive) ?? null
    const last7 = daily.slice(0, 7)
    const totalCost7d  = last7.reduce((s: number, d: any) => s + (d.costUSD     ?? 0), 0)
    const totalTokens7d = last7.reduce((s: number, d: any) => s + (d.totalTokens ?? 0), 0)
    return {
      ok: true as const,
      active,
      last7,
      totalCost7d,
      totalTokens7d,
      fetchedAt: new Date().toISOString(),
    }
  } catch (err: any) {
    return { ok: false as const, error: err?.message ?? String(err) }
  }
})

// IPC: settings
ipcMain.handle('settings:get', () => store.store)
```

**Pontos-chave da janela:**

- `frame: false` + `transparent: true` + `hasShadow: false` — sem borda, fundo transparente
- `skipTaskbar: true` — não aparece como botão na barra de tarefas do Windows
- `focusable: false` — clicar nele não tira o foco da sua janela atual
- `alwaysOnTop: true` com nível `'screen-saver'` — fica acima de quase tudo
- `movable: false` — fixo na posição configurada
- `showInactive()` — mostra sem ativar/dar foco

---

## 9. electron/preload.ts

```ts
import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('api', {
  getUsage: () => ipcRenderer.invoke('usage:get'),
  onRefresh: (cb: () => void) => {
    const handler = () => cb()
    ipcRenderer.on('refresh', handler)
    return () => ipcRenderer.removeListener('refresh', handler)
  },
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    onChange: (cb: (settings: any) => void) => {
      const handler = (_: unknown, settings: any) => cb(settings)
      ipcRenderer.on('settings:changed', handler)
      return () => ipcRenderer.removeListener('settings:changed', handler)
    },
  },
})
```

---

## 10. src/types.ts

```ts
export type WidgetPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

export type MascotState = 'sleeping' | 'watching' | 'working' | 'alert' | 'critical'

export type Settings = {
  widgetPosition: WidgetPosition
  mascotEnabled: boolean
}

export type UsageData =
  | {
      ok: true
      active: {
        totalTokens: number
        tokenLimit?: number
        costUSD?: number
        startTime: string
        endTime: string
        isActive: boolean
      } | null
      last7: Array<{ date: string; totalTokens: number; costUSD: number }>
      totalCost7d: number
      totalTokens7d: number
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
```

---

## 11. src/lib/mascotState.ts

```ts
import type { MascotState, UsageData } from '../types'

export function deriveMascotState(usage: UsageData | null): MascotState {
  if (!usage || !usage.ok || !usage.active) return 'sleeping'
  const limit = usage.active.tokenLimit
  if (!limit) return 'watching'
  const pct = (usage.active.totalTokens / limit) * 100
  if (pct < 50) return 'watching'
  if (pct < 85) return 'working'
  if (pct < 95) return 'alert'
  return 'critical'
}
```

Estados do mascote:

| Estado | Condição | Emoji |
|---|---|---|
| `sleeping` | sem bloco de 5h ativo | 💤 |
| `watching` | bloco ativo, uso < 50% | 🔎 |
| `working`  | bloco ativo, 50% ≤ uso < 85% | 🤖 |
| `alert`    | bloco ativo, 85% ≤ uso < 95% | ⚠️ |
| `critical` | bloco ativo, uso ≥ 95% | ☕ |

---

## 12. src/components/Mascot.tsx

```tsx
import type { MascotState } from '../types'
import './Mascot.css'

const EMOJI: Record<MascotState, string> = {
  sleeping: '💤',
  watching: '🔎',
  working:  '🤖',
  alert:    '⚠️',
  critical: '☕', // limite acabou, vá fazer um café
}

export function Mascot({ state }: { state: MascotState }) {
  return (
    <div className={`mascot mascot-state-${state}`} aria-hidden="true">
      {EMOJI[state]}
    </div>
  )
}
```

---

## 13. src/components/Mascot.css

```css
.mascot {
  font-size: 20px;
  line-height: 1;
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.4));
  transition: filter 300ms ease;
  flex-shrink: 0;
}

/* sleeping — leve respiração */
.mascot-state-sleeping {
  animation: mascot-breathe 3s ease-in-out infinite;
  opacity: 0.7;
}
@keyframes mascot-breathe {
  0%, 100% { transform: scale(1);    }
  50%      { transform: scale(1.06); }
}

/* watching — varredura lateral, como uma lupa procurando */
.mascot-state-watching {
  animation: mascot-scan 2.5s ease-in-out infinite;
}
@keyframes mascot-scan {
  0%, 100% { transform: translateX(0)   rotate(-8deg); }
  50%      { transform: translateX(2px) rotate(8deg);  }
}

/* working — bobbing constante */
.mascot-state-working {
  animation: mascot-bob 0.9s ease-in-out infinite;
}
@keyframes mascot-bob {
  0%, 100% { transform: translateY(0);    }
  50%      { transform: translateY(-3px); }
}

/* alert — tremor leve + brilho laranja */
.mascot-state-alert {
  animation: mascot-tremble 0.25s ease-in-out infinite;
  filter: drop-shadow(0 0 6px rgba(255, 138, 74, 0.7));
}
@keyframes mascot-tremble {
  0%, 100% { transform: translate(0, 0);      }
  25%      { transform: translate(-1px, 1px); }
  75%      { transform: translate(1px, -1px); }
}

/* critical — shake intenso + brilho vermelho pulsante */
.mascot-state-critical {
  animation: mascot-shake 0.12s linear infinite,
             mascot-pulse 0.6s ease-in-out infinite;
  filter: drop-shadow(0 0 10px rgba(255, 74, 74, 0.9));
}
@keyframes mascot-shake {
  0%, 100% { transform: translate(0, 0)      rotate(0deg);  }
  25%      { transform: translate(-2px, 1px) rotate(-3deg); }
  75%      { transform: translate(2px, -1px) rotate(3deg);  }
}
@keyframes mascot-pulse {
  0%, 100% { font-size: 20px; }
  50%      { font-size: 24px; }
}
```

---

## 14. src/App.tsx

```tsx
import { useEffect, useState } from 'react'
import type { Settings, UsageData } from './types'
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

  const mascotState = deriveMascotState(data)

  return (
    <div className="widget">
      <div className="rows">
        {renderContent(data)}
      </div>
      {settings?.mascotEnabled && <Mascot state={mascotState} />}
    </div>
  )
}

function renderContent(data: UsageData | null) {
  if (!data)       return <div className="muted">carregando…</div>
  if (!data.ok)    return <div className="error">erro: {data.error}</div>

  const a = data.active
  const pct5h  = a?.tokenLimit ? (a.totalTokens / a.tokenLimit) * 100 : 0
  const cost5h = a?.costUSD ?? 0
  const max7d  = Math.max(...data.last7.map((d) => d.totalTokens), 1)

  return (
    <>
      <Row
        label="5h"
        cells={pctCells(pct5h)}
        right={`${pct5h.toFixed(0)}%  $${cost5h.toFixed(2)}`}
      />
      <Row
        label="7d"
        cells={dailyCells(data.last7, max7d)}
        right={`$${data.totalCost7d.toFixed(2)}`}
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
```

---

## 15. src/main.tsx

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
```

---

## 16. src/index.css

```css
:root {
  --bg: rgba(20, 20, 22, 0.85);
  --border: rgba(255, 255, 255, 0.06);
  --text: #d8d8d8;
  --muted: #8a8a8a;
  --cell-on: #4aa3ff;
  --cell-warn: #ff8a4a;
  --cell-off: #2a2a2c;
  --error: #ff6b6b;
}

* { box-sizing: border-box; }
html, body, #root { margin: 0; height: 100%; }

body {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  background: transparent;
  color: var(--text);
  user-select: none;
  overflow: hidden;
}

.widget {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 100%;
  margin: 0;
  padding: 8px 12px;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 10px;
  backdrop-filter: blur(12px);
}

.rows {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
}

.label {
  width: 22px;
  color: var(--muted);
}

.bar {
  display: flex;
  gap: 2px;
  flex: 1;
}

.cell {
  width: 11px;
  height: 11px;
  border-radius: 1px;
  background: var(--cell-off);
  transition: background 200ms ease;
}
.cell.on   { background: var(--cell-on); }
.cell.warn { background: var(--cell-warn); }

.value {
  color: var(--text);
  min-width: 78px;
  text-align: right;
}

.muted { color: var(--muted); padding: 4px; font-size: 11px; }
.error { color: var(--error); padding: 4px; font-size: 11px; }
```

---

## 17. index.html

```html
<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'" />
    <title>Claudinho</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

---

## 18. .gitignore

```
node_modules/
out/
release/
dist/
.DS_Store
*.log
.env
.env.local
```

---

## 19. LICENSE (MIT)

```
MIT License

Copyright (c) 2026 Guilherme Winck Ferrari

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 20. README.md

```markdown
# Claudinho

Always-visible Windows widget that shows your **Claude Code** usage in real time.

Reads usage data locally from `~/.claude/projects/**/*.jsonl` via [`ccusage`](https://github.com/ryoppippi/ccusage). No accounts, no telemetry, nothing leaves your machine.

![screenshot](docs/screenshot.png)

## Features

- **Always visible** — anchors to a corner of your screen, never blocks anything, never steals focus
- 5-hour rolling window (current Claude Code billing block) + 7-day overview
- Auto-refresh every 60 seconds
- Optional emoji mascot that reacts to your usage level (💤 → 🔎 → 🤖 → ⚠️ → ☕)
- Right-click the widget for: position, mascot toggle, start with Windows, refresh, quit

## Requirements

- Windows 10 or 11
- [Claude Code](https://docs.claude.com/en/docs/claude-code) installed and used at least once (so there's data in `~/.claude/projects/`)

## Install

Grab the latest `.exe` from the [Releases page](../../releases) and run it. NSIS installer.

## Run from source

```bash
git clone https://github.com/zGUiWF/claudinho.git
cd claudinho
npm install
npm run dev
```

## Build the installer locally

```bash
npm run dist
```

Output goes to `release/`.

## License

MIT
```

---

## 21. .github/workflows/release.yml

```yaml
name: Release

on:
  push:
    tags:
      - 'v*'

jobs:
  build:
    runs-on: windows-latest
    permissions:
      contents: write
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install
        run: npm ci

      - name: Build installer
        run: npm run dist
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}

      - name: Upload to GitHub Release
        uses: softprops/action-gh-release@v2
        with:
          files: |
            release/*.exe
            release/latest.yml
          generate_release_notes: true
          draft: false
          prerelease: false
```

---

## 22. Ícone (assets/)

Apenas um arquivo necessário:

- `assets/icon.ico` — usado pelo NSIS no `.exe`. Como o widget é uma janela sem ícone na taskbar, **não precisa** de ícone separado pra exibição em runtime.

Gerar a partir de um PNG qualquer:

```bash
magick fonte.png -define icon:auto-resize=16,32,48,256 assets/icon.ico
```

Se você não tem o ImageMagick, qualquer conversor online funciona. Por ser usado só no instalador, qualquer ícone 256×256 serve. Se preferir, no v1.0 dá pra usar um genérico — pode trocar depois.

---

## 23. Roteiro de implementação (ordem sugerida)

1. `npm init -y` + instalar deps do `package.json`.
2. Criar pastas e arquivos de configuração (`tsconfig*`, `electron.vite.config.ts`, `.gitignore`).
3. Implementar `electron/store.ts` com defaults.
4. Implementar `electron/main.ts` + `electron/preload.ts` com `usage:get` retornando mock fake.
5. **Validar comportamento da janela:**
   - aparece sempre visível na posição configurada (default bottom-right)
   - não aparece na taskbar do Windows
   - clicar nela não rouba foco do app que estava em primeiro plano
   - clique direito abre o menu de contexto
   - mudar "Posição do widget" no menu reposiciona instantaneamente
6. Implementar `src/App.tsx`, `Row`, `index.css` consumindo o mock. Ajustar o visual até ficar compacto e legível.
7. Implementar `Mascot.tsx` + `Mascot.css` + `mascotState.ts`. Validar visualmente os 5 estados forçando mocks que produzem cada um.
8. Trocar o mock do IPC `usage:get` pelo `await import('ccusage/data-loader')`. Testar com dados reais.
9. Tratar edge cases:
   - `~/.claude/projects/` vazio ou inexistente → estado `sleeping` + bars vazias
   - Erro de leitura → mostrar `data.error` no widget
   - Sem janela ativa de 5h → barra 5h em 0%, 7d ainda renderiza
10. Empacotar com `npm run dist`. Instalar o `.exe` e validar tudo do ponto 5 + 6 em produção.
11. Criar repo público no GitHub (`https://github.com/zGUiWF/claudinho`), push, tag `v1.0.0`, validar workflow gerando release com `.exe`.

---

## 24. Critérios de aceitação

- [ ] Widget aparece **na inicialização**, sem clique nenhum, na posição configurada.
- [ ] **Não aparece** como botão na barra de tarefas do Windows.
- [ ] Não rouba foco da janela ativa quando aparece nem quando atualiza.
- [ ] Fica acima de outras janelas (always-on-top).
- [ ] Clique direito sobre o widget abre menu de contexto com: Atualizar agora, Posição do widget, Mostrar mascote, Iniciar com Windows, Sair.
- [ ] Trocar a posição no submenu reposiciona o widget instantaneamente.
- [ ] Bloco de 5h mostra porcentagem e custo da janela ativa; cores: azul até 85%, laranja a partir daí.
- [ ] Linha de 7d mostra distribuição diária e custo total.
- [ ] Auto-refresh acontece a cada 60s sem flicker.
- [ ] Mascote desligado por padrão.
- [ ] Quando ligado, mascote aparece à direita das duas linhas e anima conforme o estado:
  - 💤 sem bloco ativo, respiração lenta
  - 🔎 < 50%, varredura lateral
  - 🤖 50–85%, bobbing
  - ⚠️ 85–95%, tremor leve com glow laranja
  - ☕ ≥ 95%, shake intenso com pulso vermelho
- [ ] Preferência de posição + mascote persistem entre reinicializações (`%APPDATA%/claudinho/config.json`).
- [ ] Sem dados → mensagem "carregando…"; erro → "erro: …".
- [ ] `npm run dist` gera `.exe` NSIS funcional em `release/`.
- [ ] Push de tag `v*` cria release no GitHub com o `.exe` anexado.
- [ ] Segunda execução do `.exe` não cria segunda instância (single instance lock).

---

## 25. Pontos de atenção

- **`focusable: false`** é o que evita roubar foco quando o widget aparece ou atualiza. Sem isso, abrir o app interrompe o que o usuário estava digitando.
- **`skipTaskbar: true`** é o que tira o botão da taskbar. Junto com `frame: false`, garante o look minimalista.
- **`setAlwaysOnTop(true, 'screen-saver')`** é o nível mais alto disponível no Electron pra Windows — mantém o widget visível até em fullscreen de algumas apps.
- **`win.showInactive()`** em vez de `win.show()` — mostra sem ativar a janela.
- **Single instance lock** (`app.requestSingleInstanceLock()`) impede duas instâncias se o usuário clicar duas vezes no atalho.
- **`movable: false`** trava a posição. O usuário muda via menu, não arrastando. Isso simplifica o v1.0 (sem código de drag, sem persistir coordenadas custom).
- **ESM vs CJS:** `ccusage` é ESM-only. Usar `await import(...)` no main (que é CJS) funciona. `electron-store` é ESM a partir da v9; v10 é o que está em `dependencies`. Se der erro de require/import, considere `electron-store@^8` que é CJS.
- **`asarUnpack` do `ccusage`** é obrigatório no build de produção.
- **Right-click no Windows com `focusable: false`** funciona — o evento `context-menu` é capturado pelo `webContents` independente de foco.

---

## 26. Comandos rápidos

```bash
# dev
npm run dev

# build
npm run build

# typecheck
npm run typecheck

# instalador
npm run dist

# release
git tag v1.0.0
git push origin v1.0.0
```

---

## 27. Roadmap pós-v1.0

- Suporte a Codex (companion package do ccusage), com sigla `C/A` separando os dois.
- Drag pra reposicionar com coordenadas custom (persistir x/y em vez de só os 4 cantos).
- macOS / Linux (tray e janelas comportam-se diferente — não trivial).
- Notificação de sistema quando entrar em `alert` ou `critical`.
- Mais estados de mascote (ex.: comemoração quando reseta o bloco de 5h).
- Stats expandidas em modal opcional (semanas anteriores, breakdown por modelo).
