import { create } from 'zustand'
import { api } from '../services/api'
import { toList } from '../utils/format'

export const useCare = create((set, get) => ({
  patients: [], selectedId: localStorage.getItem('hv-patient') || null, loading: false, error: null, online: {},
  async load() {
    set({ loading: true, error: null })
    try {
      const patients = toList(await api.caregiverPatients())
      let sel = get().selectedId
      if (!patients.find((p) => String(p.id) === String(sel))) sel = patients[0]?.id ?? null
      set({ patients, selectedId: sel, loading: false })
    } catch (error) { set({ loading: false, error }) }
  },
  select(id) { localStorage.setItem('hv-patient', id); set({ selectedId: id }) },
  setOnline(id, v) { set((s) => ({ online: { ...s.online, [id]: v } })) },
  selected: () => get().patients.find((p) => String(p.id) === String(get().selectedId))
}))
