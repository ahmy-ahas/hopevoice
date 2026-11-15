import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import PatientGate from '../../components/caregiver/PatientBar'
import { Async, Field, Select } from '../../components/common/ui'
import { useFeed, actLabel } from '../../hooks/useFeed'
import { api } from '../../services/api'
import { fmtTime, sameDay } from '../../utils/format'
import { useSettings } from '../../store/settings'

function Body() {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.language)
  const q = useFeed(api.activity, 'activity')
  const types = [...new Set((q.data || []).map((a) => a.type).filter(Boolean))]
  const [day, setDay] = useState(''), [type, setType] = useState('all')
  const rows = (q.data || []).filter((a) => sameDay(a.created_at, day) && (type === 'all' || a.type === type))

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-dev border-2 border-ink shadow-dev space-y-4">
        <h1 className="text-3xl font-extrabold text-navy tracking-tight">{t('cg.activity')}</h1>
        <div className="flex flex-wrap gap-4 items-end pt-2">
          <Field id="d" label={t('cg.date')} type="date" value={day} onChange={(e) => setDay(e.target.value)} />
          <Select id="ty" label={t('cg.type')} value={type} onChange={setType} options={[{ value: 'all', label: t('cg.all') }, ...types.map((x) => ({ value: x, label: actLabel({ type: x }) }))]} />
        </div>
      </div>

      <div className="bg-white p-6 rounded-dev border-2 border-ink shadow-dev">
        <Async q={q}>{!rows.length ? <p className="py-4 opacity-80 text-sm font-medium">{t('cg.noActivity')}</p> : (
          <ul className="divide-y-2 divide-line" aria-live="polite">
            {rows.map((a) => (
              <li key={a.id ?? a.created_at} className="py-3.5 flex justify-between gap-4 hover:bg-paper/30 transition-colors">
                <span className="font-bold text-ink">{actLabel(a)}</span>
                <time className="text-xs opacity-70 shrink-0 font-semibold">{fmtTime(a.created_at, lang)}</time>
              </li>
            ))}
          </ul>)}
        </Async>
      </div>
    </div>
  )
}

export default function Activity() { return <PatientGate><Body /></PatientGate> }
