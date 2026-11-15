import { create } from 'zustand'
import i18n from '../translations'
import { api } from '../services/api'
import { fromServer, toServer } from '../services/api/settingsMap'

const KEY = 'hv-settings'
export const DEFAULTS = {
  language: 'en', cameraId: '', sensitivity: 1, dwellMs: 1500, blinkMs: 500, selectionMode: 'dwell',
  ttsRate: 1, emotionEnabled: true, highContrast: false, largeText: false, showPreview: true
}
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }

export function applyDocument(s) {
  const el = document.documentElement
  el.lang = s.language; el.dir = s.language === 'ur' ? 'rtl' : 'ltr'
  el.dataset.large = String(!!s.largeText); el.dataset.contrast = s.highContrast ? 'high' : 'normal'
}

export const useSettings = create((set, get) => ({
  ...DEFAULTS, ...saved(),
  patientId: null, syncError: '', unavailable: false,
  _persist() { const { patientId, syncError, unavailable, ...rest } = get(); const { _persist, load, update, setLanguage, applyLanguage, ...s } = rest; localStorage.setItem(KEY, JSON.stringify(s)); applyDocument(s) },
  async load(patientId) {
    set({ patientId })
    try {
      const remote = fromServer(await api.getSettings(patientId))
      const patch = Object.fromEntries(Object.keys(DEFAULTS).filter((k) => remote[k] !== undefined && remote[k] !== null).map((k) => [k, remote[k]]))
      set({ ...patch, unavailable: false, syncError: '' })
      i18n.changeLanguage(get().language)
      get()._persist()
    } catch (e) { set({ unavailable: e?.response?.status === 404 }) }
  },
  async update(patch) {
    set(patch); get()._persist()
    if (patch.language) i18n.changeLanguage(patch.language)
    const { patientId } = get()
    if (!patientId) return true
    try { await api.updateSettings(patientId, toServer(patch)); set({ syncError: '' }); return true }
    catch (e) { set({ syncError: 'err.settingsSync' }); return false }
  },
  setLanguage(language) { return get().update({ language }) },
  applyLanguage(language) { set({ language }); i18n.changeLanguage(language); get()._persist() }
}))

applyDocument(useSettings.getState())
