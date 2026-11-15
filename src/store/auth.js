import { create } from 'zustand'
import { api } from '../services/api'
import { TOKEN_KEY, setExpiredHandler } from '../services/api/client'
import { socket } from '../services/websocket/socket'
import { useSettings } from './settings'

const expOf = (t) => { try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp * 1000 } catch { return null } }
let timer = null

export const useAuth = create((set, get) => ({
  token: localStorage.getItem(TOKEN_KEY), user: null, profile: null, ready: false, expired: false, expiresAt: null,

  schedule(token) {
    clearTimeout(timer)
    const exp = token ? expOf(token) : null
    set({ expiresAt: exp })
    if (exp) timer = setTimeout(() => get().logout(true), Math.min(Math.max(exp - Date.now(), 0), 2 ** 31 - 1))
  },
  async loadSession() {
    const token = get().token
    if (!token) return set({ ready: true })
    get().schedule(token)
    try {
      const user = await api.me()
      const profile = await (user.role === 'patient' ? api.patientMe() : api.caregiverMe())
      set({ user, profile, ready: true })
      if (!localStorage.getItem('hv-settings') && ['en', 'ur'].includes(user.preferred_language)) useSettings.getState().applyLanguage(user.preferred_language)
      if (user.role === 'patient') useSettings.getState().load(profile.id)
    } catch (e) {
      if (e?.response?.status === 401) get().logout()
      set({ ready: true })
    }
  },
  async login(email, password) {
    const res = await api.login({ email, password })
    const token = res.access_token || res.token
    if (!token) throw new Error('No token returned')
    localStorage.setItem(TOKEN_KEY, token)
    set({ token, expired: false })
    await get().loadSession()
    return get().user
  },
  logout(expired = false) {
    clearTimeout(timer)
    socket.disconnect()
    localStorage.removeItem(TOKEN_KEY)
    useSettings.setState({ patientId: null })
    set({ token: null, user: null, profile: null, expired, expiresAt: null })
  }
}))

setExpiredHandler(() => useAuth.getState().logout(true))
