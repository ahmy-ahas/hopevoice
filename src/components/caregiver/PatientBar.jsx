import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useCare } from '../../store/care'
import { Notice, Spinner } from '../common/ui'

// Wraps caregiver pages: handles loading / no patient / selection. Renders children when a patient is selected.
export default function PatientGate({ children }) {
  const { t } = useTranslation()
  const { patients, selectedId, select, loading, error, online } = useCare()
  if (loading && !patients.length) return <Spinner />
  if (error && !patients.length) return <Notice kind="error">{t('err.generic')}</Notice>
  if (!patients.length) return <div className="space-y-3"><p className="text-lg">{t('cg.noPatient')}</p><Link to="/caregiver/patients" className="inline-flex items-center min-h-[52px] px-5 rounded-dev bg-forest text-paper font-bold">{t('cg.connect')}</Link></div>
  const on = online[selectedId]
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4 border-b-2 border-line pb-3">
        <label className="font-semibold" htmlFor="pt">{t('cg.patient')}</label>
        <select id="pt" value={selectedId ?? ''} onChange={(e) => select(e.target.value)} className="min-h-[44px] rounded-dev border-2 border-ink bg-white px-3 font-bold">
          {patients.map((p) => <option key={p.id} value={p.id}>{p.full_name || p.name || p.id}</option>)}
        </select>
        <span className="font-semibold" role="status">{on === undefined ? t('cg.statusUnknown') : on ? t('cg.online') : t('cg.offline')}</span>
      </div>
      {children}
    </div>
  )
}
