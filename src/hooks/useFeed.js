import { useRef } from 'react'
import i18n from '../translations'
import { useCare } from '../store/care'
import { useLoad } from './useLoad'
import { useLiveEvents } from './useLive'
import { normMessage, normAlert } from '../services/api/normalize'

// Loads a patient-scoped list and keeps it live with the backend's WebSocket events.
// kind: 'messages' (new_message) | 'alerts' (emergency_alert, alert_acknowledged) | 'activity' (refetch on any event)
export function useFeed(fetcher, kind, limit = 100) {
  const pid = useCare((s) => s.selectedId)
  const q = useLoad(() => (pid ? fetcher({ patient_id: pid, limit }) : Promise.resolve([])), [pid])
  const timer = useRef(null)
  const mine = (d) => String(d.patient_id ?? pid) === String(pid)
  useLiveEvents((e) => {
    if (kind === 'messages' && e.type === 'new_message' && mine(e.data)) {
      const m = normMessage(e.data)
      q.setData((d) => [m, ...(d || []).filter((x) => x.id !== m.id)])
    }
    if (kind === 'alerts' && e.type === 'emergency_alert' && mine(e.data)) {
      const a = normAlert(e.data)
      q.setData((d) => [a, ...(d || []).filter((x) => x.id !== a.id)])
    }
    if (kind === 'alerts' && e.type === 'alert_acknowledged') {
      q.setData((d) => (d || []).map((a) => (String(a.id) === String(e.data.alert_id) ? { ...a, status: 'acknowledged', acknowledged_at: e.data.acknowledged_at } : a)))
    }
    if (kind === 'activity' && ['new_message', 'emergency_alert', 'alert_acknowledged'].includes(e.type)) {
      clearTimeout(timer.current); timer.current = setTimeout(q.reload, 700)
    }
  })
  return { pid, ...q }
}
export const isAck = (a) => a.status === 'acknowledged' || !!a.acknowledged_at

// Translated label for an activity type; falls back to the backend's own description.
const ALIAS = { alert_created: 'emergency_alert', emergency_alert_created: 'emergency_alert', alert_acknowledged: 'emergency_alert_acknowledged' }
export function actLabel(a) {
  const key = ALIAS[a.type] || a.type
  return i18n.exists(`act.${key}`) ? i18n.t(`act.${key}`) : a.detail || a.type
}
