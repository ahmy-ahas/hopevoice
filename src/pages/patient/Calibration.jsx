import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useTracker } from '../../components/camera/TrackerProvider'
import { api } from '../../services/api'
import { errorMessage } from '../../services/api/client'
import { fitModel, median } from '../../utils/gaze'
import { latestCalibration } from '../../utils/calibration'
import { useAuth } from '../../store/auth'
import { useSettings } from '../../store/settings'
import { Button, Notice } from '../../components/common/ui'

const G = [0.1, 0.5, 0.9]
const TARGETS = G.flatMap((y) => G.map((x) => ({ x, y })))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const GOOD = 0.12 // mean error (fraction of screen) considered acceptable

export default function Calibration() {
  const { t } = useTranslation()
  const tr = useTracker()
  const patientId = useAuth((s) => s.profile?.id)
  const [phase, setPhase] = useState('intro') // intro | running | done | failed
  const [idx, setIdx] = useState(0)
  const [res, setRes] = useState(null)
  const [saveErr, setSaveErr] = useState('')
  const [reason, setReason] = useState('')
  const cancel = useRef(false), existing = useRef(null)

  useEffect(() => { api.calibration().then((d) => { existing.current = latestCalibration(d) }).catch(() => {}); return () => { cancel.current = true } }, [])

  const run = async () => {
    cancel.current = false; setPhase('running'); setSaveErr(''); setReason('')
    const samples = []
    for (let i = 0; i < TARGETS.length; i++) {
      setIdx(i); await sleep(900)
      const fx = [], fy = [], end = performance.now() + 1200
      while (performance.now() < end) { if (cancel.current) return; const f = tr.getFeatures(); if (f) { fx.push(f.fx); fy.push(f.fy) } await sleep(40) }
      if (fx.length < 10) { setReason('noFace'); setPhase('failed'); return }
      samples.push({ fx: median(fx), fy: median(fy), sx: TARGETS[i].x, sy: TARGETS[i].y })
    }
    const fit = fitModel(samples)
    if (!fit) { setReason('fit'); setPhase('failed'); return }
    tr.setModel(fit.model)
    const st = useSettings.getState()
    const body = { calibration_data: { model: fit.model, error: fit.error, points: samples.map((s) => ({ target_x: s.sx, target_y: s.sy, feature_x: s.fx, feature_y: s.fy })), screen: { width: window.innerWidth, height: window.innerHeight } }, sensitivity: st.sensitivity, dwell_time: st.dwellMs / 1000 }
    try {
      const saved = existing.current?.id ? await api.updateCalibration(existing.current.id, body) : await api.saveCalibration({ patient_id: patientId, ...body })
      existing.current = saved?.id || saved?._id ? { ...saved, id: saved.id ?? saved._id } : existing.current
    } catch (e) { setSaveErr(errorMessage(e)) }
    setRes(fit.error); setPhase(fit.error <= GOOD ? 'done' : 'failed'); if (fit.error > GOOD) setReason('accuracy')
  }

  if (phase === 'running') {
    const p = TARGETS[idx]
    return (
      <div data-gaze-block className="fixed inset-0 z-[60] bg-paper" role="dialog" aria-label={t('cal.title')}>
        <p className="absolute top-4 inset-x-0 text-center font-bold text-lg text-navy" role="status">{t('cal.progress', { n: idx + 1, total: TARGETS.length })}</p>
        <div className="absolute inset-x-8 top-12 h-2.5 bg-line rounded-full overflow-hidden border border-navy/20"><div className="h-full bg-navy rounded-full transition-all" style={{ width: `${(idx / TARGETS.length) * 100}%` }} /></div>
        <div className="absolute h-14 w-14 -ms-7 -mt-7 rounded-full border-4 border-ink bg-amber shadow-dev flex items-center justify-center transition-all duration-300" style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }} aria-hidden><div className="h-3 w-3 rounded-full bg-navy-dark" /></div>
        <Button variant="ghost" className="absolute bottom-4 start-4" onClick={() => { cancel.current = true; setPhase('intro') }}>{t('common.cancel')}</Button>
      </div>
    )
  }
  return (
    <div className="space-y-6 max-w-2xl bg-white p-6 sm:p-8 rounded-dev border-2 border-ink shadow-dev">
      <h1 className="text-3xl font-extrabold text-navy tracking-tight">{t('cal.title')}</h1>
      <p className="text-lg text-ink/85 font-medium leading-relaxed">{t('cal.intro')}</p>
      <ol className="list-decimal ps-6 space-y-2 text-base font-medium">{['cal.s1', 'cal.s2', 'cal.s3'].map((k) => <li key={k}>{t(k)}</li>)}</ol>
      {!tr.running && <Notice kind="warn">{t('cal.needCamera')} <Button size="sm" className="ms-3" onClick={tr.start} loading={['requesting', 'loading'].includes(tr.status)}>{t('home.startEye')}</Button></Notice>}
      {tr.running && !tr.faceFound && <Notice kind="warn">{t('camera.status.noFace')}</Notice>}
      {phase === 'done' && <Notice kind="ok">{t('cal.success')}</Notice>}
      {phase === 'failed' && <Notice kind="error">{t(`cal.fail.${reason}`)}</Notice>}
      {res !== null && <p className="text-sm font-bold text-navy opacity-80">{t('cal.error', { v: (res * 100).toFixed(1) })}</p>}
      {saveErr && <Notice kind="error">{t('cal.saveFailed')} {saveErr}</Notice>}
      <div className="flex flex-wrap gap-3 pt-2">
        <Button size="lg" disabled={!tr.running || !tr.faceFound} onClick={run}>{phase === 'intro' ? t('cal.start') : t('cal.redo')}</Button>
        <Link to="/patient" className="inline-flex items-center min-h-[80px] px-6 rounded-dev border-2 border-ink bg-paper font-bold keycap hover:bg-navy-tint transition-all">{t('common.back')}</Link>
      </div>
    </div>
  )
}
