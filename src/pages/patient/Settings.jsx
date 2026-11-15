import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useSettings } from '../../store/settings'
import { useTracker } from '../../components/camera/TrackerProvider'
import { useSpeech } from '../../hooks/useSpeech'
import { useAuth } from '../../store/auth'
import { Button, Field, Notice, Range, Select, Toggle } from '../../components/common/ui'
import { api } from '../../services/api'
import { errorMessage } from '../../services/api/client'
import LangSwitch from '../../components/common/LangSwitch'

export default function Settings() {
  const { t } = useTranslation()
  const s = useSettings()
  const tr = useTracker()
  const { speak } = useSpeech()
  const { logout, profile } = useAuth()
  const info = profile?.profile_information || {}
  const [pf, setPf] = useState({ phone: info.phone || '', date_of_birth: info.date_of_birth || '', condition: info.condition || '' })
  const [ps, setPs] = useState({ busy: false, error: '', ok: false })
  const code = profile?.connection_code ?? profile?.invite_code ?? profile?.patient_code
  const saveProfile = async (e) => {
    e.preventDefault(); setPs({ busy: true, error: '', ok: false })
    try { const r = await api.updatePatient(profile.id, { profile_information: { ...info, ...pf } }); useAuth.setState({ profile: { ...profile, ...r } }); setPs({ busy: false, error: '', ok: true }) }
    catch (err) { setPs({ busy: false, error: errorMessage(err), ok: false }) }
  }
  const [cams, setCams] = useState([])
  useEffect(() => { navigator.mediaDevices?.enumerateDevices?.().then((d) => setCams(d.filter((x) => x.kind === 'videoinput'))).catch(() => {}) }, [tr.status])
  const up = (patch) => s.update(patch)
  const changeCam = async (id) => { await up({ cameraId: id }); if (tr.running) { tr.stop(); setTimeout(tr.start, 300) } }
  const camOpts = [{ value: '', label: t('set.defaultCamera') }, ...cams.map((c, i) => ({ value: c.deviceId, label: c.label || `${t('set.camera')} ${i + 1}` }))]

  return (
    <div className="space-y-8 max-w-2xl bg-white p-6 sm:p-8 rounded-dev border-2 border-ink shadow-dev">
      <h1 className="text-3xl font-extrabold text-navy tracking-tight">{t('nav.settings')}</h1>
      {s.syncError && <Notice kind="error">{t(s.syncError)}</Notice>}
      {s.unavailable && <Notice kind="warn">{t('err.unavailable')}</Notice>}

      <section className="space-y-4">
        <h2 className="text-lg font-extrabold uppercase tracking-wide text-navy">{t('set.language')}</h2>
        <LangSwitch />
      </section>

      <section className="space-y-4 border-t-2 border-line pt-6">
        <h2 className="text-lg font-extrabold uppercase tracking-wide text-navy">{t('set.eye')}</h2>
        <Select id="cam" label={t('set.camera')} value={s.cameraId} onChange={changeCam} options={camOpts} />
        <Select id="mode" label={t('set.mode')} value={s.selectionMode} onChange={(v) => up({ selectionMode: v })} options={[{ value: 'dwell', label: t('mode.dwell') }, { value: 'blink', label: t('mode.blink') }]} />
        <Range id="sens" label={t('set.sensitivity')} value={s.sensitivity} min={0.5} max={2} step={0.1} onChange={(v) => up({ sensitivity: v })} fmt={(v) => `${v.toFixed(1)}×`} />
        <Range id="dwell" label={t('set.dwell')} value={s.dwellMs} min={600} max={4000} step={100} onChange={(v) => up({ dwellMs: v })} fmt={(v) => `${(v / 1000).toFixed(1)} s`} />
        <Range id="blink" label={t('set.blink')} value={s.blinkMs} min={250} max={1500} step={50} onChange={(v) => up({ blinkMs: v })} fmt={(v) => `${(v / 1000).toFixed(2)} s`} />
        <p className="text-sm opacity-80">{t('set.blinkHelp')}</p>
        <Toggle id="prev" label={t('set.preview')} checked={s.showPreview} onChange={(v) => up({ showPreview: v })} />
        <Link to="/patient/calibration" className="inline-flex items-center min-h-[52px] px-5 rounded-dev border-2 border-ink bg-paper font-bold keycap hover:bg-navy-tint transition-all">{t('set.calibrate')}</Link>
      </section>

      <section className="space-y-4 border-t-2 border-line pt-6">
        <h2 className="text-lg font-extrabold uppercase tracking-wide text-navy">{t('set.speech')}</h2>
        <Range id="rate" label={t('set.rate')} value={s.ttsRate} min={0.5} max={1.5} step={0.1} onChange={(v) => up({ ttsRate: v })} fmt={(v) => `${v.toFixed(1)}×`} />
        <Button variant="ghost" onClick={() => speak(t('set.testPhrase'), s.language)}>{t('set.testSpeech')}</Button>
      </section>

      <section className="space-y-2 border-t-2 border-line pt-6">
        <h2 className="text-lg font-extrabold uppercase tracking-wide text-navy">{t('set.emotion')}</h2>
        <Toggle id="emo" label={t('set.emotionOn')} checked={s.emotionEnabled} onChange={(v) => up({ emotionEnabled: v })} />
        <p className="text-sm opacity-80">{t('set.emotionHelp')}</p>
        {s.emotionEnabled && tr.running && <p className="font-semibold text-navy" role="status">{t('set.detected')}: <span className="font-bold">{t(`emo.${tr.expression}`)}</span></p>}
      </section>

      <section className="space-y-2 border-t-2 border-line pt-6">
        <h2 className="text-lg font-extrabold uppercase tracking-wide text-navy">{t('set.access')}</h2>
        <Toggle id="hc" label={t('set.contrast')} checked={s.highContrast} onChange={(v) => up({ highContrast: v })} />
        <Toggle id="lt" label={t('set.largeText')} checked={s.largeText} onChange={(v) => up({ largeText: v })} />
      </section>

      <section className="space-y-3 border-t-2 border-line pt-6">
        <h2 className="text-lg font-extrabold uppercase tracking-wide text-navy">{t('set.connection')}</h2>
        {code ? (
          <div className="bg-navy-tint border-2 border-navy rounded-dev p-4 shadow-dev-sm inline-block">
            <p className="text-3xl font-extrabold latin tracking-widest text-navy select-all" aria-label={t('set.connection')}>{code}</p>
          </div>
        ) : <Notice kind="warn">{t('set.noCode')}</Notice>}
        <p className="text-sm opacity-80">{t('set.connectionHelp')}</p>
      </section>

      <form onSubmit={saveProfile} className="space-y-4 border-t-2 border-line pt-6" noValidate>
        <h2 className="text-lg font-extrabold uppercase tracking-wide text-navy">{t('set.profile')}</h2>
        <Field id="pf-ph" label={t('auth.phone')} type="tel" value={pf.phone} onChange={(e) => setPf({ ...pf, phone: e.target.value })} />
        <Field id="pf-dob" label={t('auth.dob')} type="date" value={pf.date_of_birth} onChange={(e) => setPf({ ...pf, date_of_birth: e.target.value })} />
        <Field id="pf-c" label={t('auth.condition')} value={pf.condition} onChange={(e) => setPf({ ...pf, condition: e.target.value })} />
        {ps.error && <Notice kind="error">{ps.error}</Notice>}{ps.ok && <Notice kind="ok">{t('set.profileSaved')}</Notice>}
        <Button type="submit" loading={ps.busy}>{t('set.saveProfile')}</Button>
      </form>

      <div className="pt-2">
        <Button variant="ghost" onClick={() => logout()}>{t('auth.logout')}</Button>
      </div>
    </div>
  )
}
