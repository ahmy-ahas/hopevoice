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
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold">{t('cg.alerts')}</h1>
      {err && <Notice kind="error">{t('cg.ackFailed')} {err}</Notice>}
      <Async q={q}>{!q.data?.length ? <p className="py-4 opacity-80">{t('cg.noAlerts')}</p> : (
        <ul className="space-y-3" aria-live="polite">
          {q.data.map((a) => (
            <li key={a.id} className={`rounded-dev border-2 p-4 flex flex-wrap items-center justify-between gap-3 ${isAck(a) ? 'border-line bg-white' : 'border-alert bg-alert-tint'}`}>
              <div>
                <p className="text-xl font-extrabold">{a.patient_name || patients.find((x) => String(x.id) === String(a.patient_id))?.full_name || p?.full_name}</p>
                <p>{a.message}</p>
                <p className="text-sm opacity-80">{fmtTime(a.created_at, lang)} · <strong>{t(`alertStatus.${a.status}`, { defaultValue: a.status })}{isAck(a) && a.acknowledged_at ? ` (${fmtTime(a.acknowledged_at, lang)})` : ''}</strong></p>
              </div>
              {!isAck(a) && <Button loading={busy === a.id} onClick={() => ack(a)}>{t('cg.acknowledge')}</Button>}
            </li>))}
        </ul>)}
      </Async>
    </div>
  )
}
export default function Alerts() { return <PatientGate><Body /></PatientGate> }
