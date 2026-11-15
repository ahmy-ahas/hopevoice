import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import PatientGate from '../../components/caregiver/PatientBar'
import { Async, Button, Notice } from '../../components/common/ui'
import { useFeed, isAck } from '../../hooks/useFeed'
import { api } from '../../services/api'
import { errorMessage } from '../../services/api/client'
import { fmtTime } from '../../utils/format'
import { useSettings } from '../../store/settings'
import { useCare } from '../../store/care'

function Body() {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.language)
  const p = useCare((s) => s.selected())
  const patients = useCare((s) => s.patients)
  const q = useFeed(api.alerts, 'alerts')
  const [busy, setBusy] = useState(null), [err, setErr] = useState('')
  const ack = async (a) => {
    setBusy(a.id); setErr('')
    try { const r = await api.acknowledge(a.id); q.setData((d) => d.map((x) => (x.id === a.id ? { ...x, ...r } : x))) }
    catch (e) { setErr(errorMessage(e)) } finally { setBusy(null) }
  }
  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-dev border-2 border-ink shadow-dev space-y-2">
        <h1 className="text-3xl font-extrabold text-navy tracking-tight">{t('cg.alerts')}</h1>
        <p className="text-sm opacity-80 font-medium">Real-time emergency signals pushed by patients over live WebSockets.</p>
      </div>

      {err && <Notice kind="error">{t('cg.ackFailed')} {err}</Notice>}

      <Async q={q}>{!q.data?.length ? <p className="py-6 opacity-80 text-center font-medium bg-white rounded-dev border-2 border-ink">{t('cg.noAlerts')}</p> : (
        <ul className="space-y-4" aria-live="polite">
          {q.data.map((a) => (
            <li key={a.id} className={`rounded-dev border-2 p-5 flex flex-wrap items-center justify-between gap-4 transition-all ${isAck(a) ? 'border-line bg-white shadow-dev-sm' : 'border-alert bg-alert-tint shadow-dev-alert'}`}>
              <div className="space-y-1">
                <p className="text-xl font-extrabold text-navy">{a.patient_name || patients.find((x) => String(x.id) === String(a.patient_id))?.full_name || p?.full_name}</p>
                <p className="text-base font-medium text-ink">{a.message}</p>
                <p className="text-xs opacity-75 font-semibold">{fmtTime(a.created_at, lang)} · <strong className={isAck(a) ? 'text-forest' : 'text-alert'}>{t(`alertStatus.${a.status}`, { defaultValue: a.status })}{isAck(a) && a.acknowledged_at ? ` (${fmtTime(a.acknowledged_at, lang)})` : ''}</strong></p>
              </div>
              {!isAck(a) && <Button size="md" loading={busy === a.id} onClick={() => ack(a)}>{t('cg.acknowledge')}</Button>}
            </li>))}
        </ul>)}
      </Async>
    </div>
  )
}

export default function Alerts() { return <PatientGate><Body /></PatientGate> }
