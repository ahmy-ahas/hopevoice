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
  if (!patients.length) return (
    <div className="space-y-4 bg-white p-6 rounded-dev border-2 border-ink shadow-dev">
      <p className="text-lg font-bold text-navy">{t('cg.noPatient')}</p>
      <Link to="/caregiver/patients" className="inline-flex items-center min-h-[52px] px-5 rounded-dev bg-navy text-paper font-bold shadow-dev hover:bg-navy-dark active:translate-y-0.5 transition-all">
        {t('cg.connect')}
      </Link>
    </div>
  )

  const on = online[selectedId]
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-dev border-2 border-ink p-3.5 px-4 shadow-dev-sm">
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold uppercase tracking-wider text-navy" htmlFor="pt">
            {t('cg.patient')}
          </label>
          <select id="pt" value={selectedId ?? ''} onChange={(e) => select(e.target.value)} className="min-h-[44px] rounded-dev border-2 border-ink bg-paper px-3 font-bold text-navy focus:border-navy focus:outline-none">
            {patients.map((p) => <option key={p.id} value={p.id}>{p.full_name || p.name || p.id}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2 text-sm font-bold">
          <span className={`w-2.5 h-2.5 rounded-full ${on === undefined ? 'bg-ink/40' : on ? 'bg-forest animate-pulse' : 'bg-ink/40'}`} aria-hidden="true" />
          <span className={on ? 'text-forest-dark' : 'text-ink/70'} role="status">
            {on === undefined ? t('cg.statusUnknown') : on ? t('cg.online') : t('cg.offline')}
          </span>
        </div>
      </div>
      {children}
    </div>
  )
}
