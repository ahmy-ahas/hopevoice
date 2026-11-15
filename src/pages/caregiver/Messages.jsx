import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import PatientGate from '../../components/caregiver/PatientBar'
import { Async, Field, Select } from '../../components/common/ui'
import { useFeed } from '../../hooks/useFeed'
import { api } from '../../services/api'
import { fmtTime, sameDay } from '../../utils/format'
import { useSettings } from '../../store/settings'

function Body() {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.language)
  const q = useFeed(api.messages, 'messages')
  const [day, setDay] = useState(''), [type, setType] = useState('all')
  const rows = (q.data || []).filter((m) => sameDay(m.created_at, day) && (type === 'all' || (m.source || 'keyboard') === type))

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-dev border-2 border-ink shadow-dev space-y-4">
        <h1 className="text-3xl font-extrabold text-navy tracking-tight">{t('cg.messages')}</h1>
        <div className="flex flex-wrap gap-4 items-end pt-2">
          <Field id="d" label={t('cg.date')} type="date" value={day} onChange={(e) => setDay(e.target.value)} />
          <Select id="ty" label={t('cg.type')} value={type} onChange={setType} options={[{ value: 'all', label: t('cg.all') }, { value: 'keyboard', label: t('src.keyboard') }, { value: 'prediction', label: t('src.prediction') }, { value: 'phrase', label: t('src.phrase') }]} />
        </div>
      </div>

      <div className="bg-white p-6 rounded-dev border-2 border-ink shadow-dev">
        <Async q={q}>{!rows.length ? <p className="py-4 opacity-80 text-sm font-medium">{t('cg.noMessages')}</p> : (
          <ul className="divide-y-2 divide-line" aria-live="polite">
            {rows.map((m) => (
              <li key={m.id ?? m.created_at} className="py-4 space-y-1">
                <p className="text-2xl font-bold text-ink" lang={m.language}>{m.content}</p>
                <p className="text-xs opacity-70 font-semibold">{fmtTime(m.created_at, lang)} · {t(`lang.${m.language}`, { defaultValue: m.language })} · {t(`src.${m.source || 'keyboard'}`, { defaultValue: m.source })}</p>
              </li>
            ))}
          </ul>)}
        </Async>
      </div>
    </div>
  )
}

export default function Messages() { return <PatientGate><Body /></PatientGate> }
