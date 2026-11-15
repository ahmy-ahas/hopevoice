import { list } from '../services/api/normalize'

export function latestCalibration(d) {
  let l = list(d)
  if (!l.length && d && typeof d === 'object' && !Array.isArray(d) && (d.calibration_data || d.model || d.id || d._id)) l = [d]
  if (!l.length) return null
  const c = [...l].sort((a, b) => new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0))[0]
  return { ...c, id: c.id ?? c._id }
}
export const calModel = (c) => c?.calibration_data?.model ?? c?.model ?? null
