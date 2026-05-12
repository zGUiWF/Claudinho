import { app, BrowserWindow, Menu, ipcMain, screen } from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { store, type Plan, type WidgetPosition } from './store'
import { fetchAnthropicUsage } from './anthropicUsage'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const WIDGET_WIDTH = 260
const WIDGET_HEIGHT = 36
const MARGIN = 8

let win: BrowserWindow | null = null
let suppressMoveSave = false

function computeCornerPosition(pos: WidgetPosition) {
  const display = screen.getPrimaryDisplay()
  const { bounds, workArea } = display

  const taskbarHeight   = bounds.height - workArea.height
  const taskbarAtBottom = taskbarHeight > 0 && workArea.y === bounds.y
  const taskbarAtTop    = taskbarHeight > 0 && workArea.y > bounds.y

  const TRAY_MARGIN  = 400
  const START_MARGIN = 80

  const isRight  = pos.endsWith('right')
  const isBottom = pos.startsWith('bottom')

  const x = isRight
    ? bounds.x + bounds.width - WIDGET_WIDTH - TRAY_MARGIN
    : bounds.x + START_MARGIN

  let y: number
  if (isBottom && taskbarAtBottom) {
    y = bounds.y + workArea.height + Math.floor((taskbarHeight - WIDGET_HEIGHT) / 2)
  } else if (!isBottom && taskbarAtTop) {
    y = bounds.y + Math.floor((taskbarHeight - WIDGET_HEIGHT) / 2)
  } else if (isBottom) {
    y = bounds.y + bounds.height - WIDGET_HEIGHT - MARGIN
  } else {
    y = bounds.y + MARGIN
  }

  return { x, y }
}

function applyPosition() {
  if (!win) return
  const custom = store.store.customPosition
  const target = custom ?? computeCornerPosition(store.store.widgetPosition)
  suppressMoveSave = true
  win.setPosition(Math.round(target.x), Math.round(target.y), false)
  setTimeout(() => { suppressMoveSave = false }, 100)
}

function createWidget() {
  win = new BrowserWindow({
    width: WIDGET_WIDTH,
    height: WIDGET_HEIGHT,
    frame: false,
    resizable: false,
    movable: true,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    focusable: false,
    show: false,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  win.setAlwaysOnTop(true, 'pop-up-menu')

  const keepOnTop = setInterval(() => {
    if (win && !win.isDestroyed()) {
      win.setAlwaysOnTop(true, 'pop-up-menu')
      win.moveTop()
    }
  }, 2000)

  win.on('closed', () => clearInterval(keepOnTop))

  applyPosition()

  if (process.env.ELECTRON_RENDERER_URL) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    win.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  win.once('ready-to-show', () => win?.showInactive())

  win.on('moved', () => {
    if (suppressMoveSave || !win) return
    const [x, y] = win.getPosition()
    ;(store as any).set('customPosition', { x, y })
  })

  win.webContents.on('context-menu', () => {
    buildContextMenu().popup({ window: win! })
  })
}

function buildContextMenu(): Menu {
  const settings = store.store

  const positionItem = (label: string, value: WidgetPosition) => ({
    label,
    type: 'radio' as const,
    checked: !settings.customPosition && settings.widgetPosition === value,
    click: () => {
      ;(store as any).set('widgetPosition', value)
      ;(store as any).set('customPosition', null)
      applyPosition()
      win?.webContents.send('settings:changed', store.store)
    },
  })

  const planItem = (label: string, value: Plan) => ({
    label,
    type: 'radio' as const,
    checked: settings.plan === value,
    click: () => {
      ;(store as any).set('plan', value)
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
        { type: 'separator' },
        {
          label: 'Resetar posição',
          click: () => {
            ;(store as any).set('customPosition', null)
            applyPosition()
            win?.webContents.send('settings:changed', store.store)
          },
        },
      ],
    },
    {
      label: 'Plano',
      submenu: [
        planItem('Pro (44k)',     'pro'),
        planItem('Max 5x (88k)',  'max5'),
        planItem('Max 20x (220k)', 'max20'),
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
  const gotLock = app.requestSingleInstanceLock()
  if (!gotLock) {
    app.quit()
    return
  }

  createWidget()
})

app.on('window-all-closed', () => { /* prevent default quit; widget closes only via context menu */ })

const sumTokens = (tc: any) =>
  (tc?.inputTokens ?? 0) + (tc?.outputTokens ?? 0)

ipcMain.handle('usage:get', async () => {
  try {
    const { loadSessionBlockData, loadDailyUsageData } = await import('ccusage/data-loader')
    const [blocks, daily, anthropic] = await Promise.all([
      loadSessionBlockData(),
      loadDailyUsageData(),
      fetchAnthropicUsage(),
    ])
    const active = blocks.find((b: any) => b.isActive) ?? null
    const activeNormalized = active
      ? {
          totalTokens: sumTokens(active.tokenCounts),
          costUSD: active.costUSD ?? 0,
          startTime: active.startTime,
          endTime: active.endTime,
          isActive: true,
        }
      : null

    const last7 = daily.slice(0, 7).map((d: any) => ({
      date: d.date,
      totalTokens: sumTokens(d.tokenCounts ?? d),
      costUSD: d.costUSD ?? 0,
    }))

    const totalCost7d   = last7.reduce((s: number, d: { costUSD: number }) => s + d.costUSD, 0)
    const totalTokens7d = last7.reduce((s: number, d: { totalTokens: number }) => s + d.totalTokens, 0)

    return {
      ok: true as const,
      active: activeNormalized,
      last7,
      totalCost7d,
      totalTokens7d,
      anthropic,
      fetchedAt: new Date().toISOString(),
    }
  } catch (err: any) {
    return { ok: false as const, error: err?.message ?? String(err) }
  }
})

ipcMain.handle('settings:get', () => store.store)
