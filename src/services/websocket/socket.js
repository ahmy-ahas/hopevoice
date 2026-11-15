// One managed WebSocket for the whole app: auth, reconnect with backoff, event fan-out.
const BASE = import.meta.env.VITE_WS_BASE_URL || 'ws://localhost:8000'
const listeners = new Set()
const statusListeners = new Set()
let ws = null, path = null, token = null, retry = 0, timer = null, wantOpen = false, status = 'closed'

const setStatus = (s) => { status = s; statusListeners.forEach((f) => f(s)) }

function open() {
  if (!wantOpen || !path) return
  setStatus(retry ? 'reconnecting' : 'connecting')
  ws = new WebSocket(`${BASE}${path}?token=${encodeURIComponent(token || '')}`)
  ws.onopen = () => { retry = 0; setStatus('open') }
  ws.onmessage = (e) => {
    try {
      const m = JSON.parse(e.data)
      const evt = { type: m.type || m.event, data: m.data ?? m.payload ?? m }
      listeners.forEach((f) => f(evt))
    } catch { /* ignore non-JSON frames */ }
  }
  ws.onerror = () => {}
  ws.onclose = () => {
    ws = null
    if (!wantOpen) return setStatus('closed')
    setStatus('reconnecting')
    clearTimeout(timer)
    timer = setTimeout(open, Math.min(30000, 1000 * 2 ** retry++))
  }
}

export const socket = {
  connect(p, t) {
    if (wantOpen && p === path && t === token && ws) return
    this.disconnect()
    wantOpen = true; path = p; token = t; retry = 0
    open()
  },
  disconnect() {
    wantOpen = false; clearTimeout(timer)
    if (ws) { ws.onclose = null; ws.close(); ws = null }
    setStatus('closed')
  },
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
  onStatus(fn) { statusListeners.add(fn); fn(status); return () => statusListeners.delete(fn) }
}
