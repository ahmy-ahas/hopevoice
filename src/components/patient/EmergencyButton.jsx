import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Siren } from 'lucide-react'
import { api } from '../../services/api'
import { errorMessage } from '../../services/api/client'
import { useLiveEvents } from '../../hooks/useLive'
import { useSettings } from '../../store/settings'
import { useAuth } from '../../store/auth'
import { Button, Notice } from '../common/ui'

const LOCK_MS = 30000

// Status shown is the one the backend returns: pending (saved, not delivered), sent (delivered to a
// connected caregiver session), failed, acknowledged (via WebSocket).
export default function EmergencyButton({ compact }) {
  const { t } = useTranslation()
  const language = useSettings((s) => s.language)
  const patientId = useAuth((s) => s.profile?.id)
  const [open, setOpen] = useState(false)
  const [state, setState] = useState({ phase: 'idle' }) // idle | sending | sent | pending | failed | acknowledged
  const [lockedUntil, setLockedUntil] = useState(0)
  const [, tick] = useState(0)
  const alertId = useRef(null), busy = useRef(false)

  useEffect(() => { const i = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(i) }, [])
  useLiveEvents((e) => {
    if (e.type === 'alert_acknowledged' && alertId.current && String(e.data.alert_id) === String(alertId.current)) setState({ phase: 'acknowledged' })
  })

  const locked = Date.now() < lockedUntil
  const send = async () => {
    if (busy.current || locked) return
    busy.current = true; setOpen(false); setState({ phase: 'sending' })
    try {
      const res = await api.sendAlert({ patient_id: patientId, alert_type: 'emergency', message: t('emergency.defaultMessage'), language })
      alertId.current = res.id ?? null
      setLockedUntil(Date.now() + LOCK_MS)
      const st = res.status
      setState({ phase: st === 'failed' ? 'failed' : st === 'pending' ? 'pending' : st === 'acknowledged' ? 'acknowledged' : st === 'sent' ? 'sent' : 'pending' })
    } catch (e) { setState({ phase: 'failed', error: errorMessage(e) }) }
    finally { busy.current = false }
  }

  const secs = Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000))
  return (
    <>
      <Button variant="danger" size="lg" gaze disabled={locked || state.phase === 'sending'} onClick={() => setOpen(true)} className={`${compact ? 'min-w-[160px]' : 'w-full'} !bg-alert !border-ink shadow-dev-alert font-extrabold`}>
        <Siren className="h-7 w-7" aria-hidden />{locked ? t('emergency.wait', { s: secs }) : t('emergency.button')}
      </Button>
      {state.phase !== 'idle' && <div className={compact ? 'fixed bottom-28 end-3 z-40 max-w-xs shadow-dev' : 'mt-3'}><AlertStatus state={state} t={t} /></div>}
      {open && (
        <div data-gaze-block className="fixed inset-0 z-50 bg-ink/75 backdrop-blur-[2px] flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-labelledby="em-t">
          <div className="bg-paper border-4 border-alert rounded-dev p-6 sm:p-8 w-full max-w-xl space-y-6 shadow-dev">
            <h2 id="em-t" className="text-3xl font-extrabold text-alert tracking-tight">{t('emergency.confirmTitle')}</h2>
            <p className="text-lg text-ink/90 font-medium leading-relaxed">{t('emergency.confirmBody')}</p>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <Button variant="ghost" size="lg" gaze autoFocus onClick={() => setOpen(false)}>{t('common.cancel')}</Button>
              <Button variant="danger" size="lg" gaze onClick={send}>{t('emergency.confirm')}</Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function AlertStatus({ state, t }) {
  const p = state.phase
  if (p === 'sending') return <Notice>{t('emergency.sending')}</Notice>
  if (p === 'failed') return <Notice kind="error">{t('emergency.failed')} {state.error}</Notice>
  if (p === 'pending') return <Notice kind="warn"><strong>{t('emergency.pending')}</strong> {t('emergency.pendingHelp')}</Notice>
  if (p === 'acknowledged') return <Notice kind="ok"><strong>{t('emergency.acknowledged')}</strong></Notice>
  return <Notice kind="ok"><strong>{t('emergency.sent')}</strong> {t('emergency.notified')}</Notice>
}
