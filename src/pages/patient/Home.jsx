import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Camera, Eye } from 'lucide-react'
import { useAuth } from '../../store/auth'
import { useSettings } from '../../store/settings'
import { useTracker } from '../../components/camera/TrackerProvider'
import { useLoad } from '../../hooks/useLoad'
import { useSpeech } from '../../hooks/useSpeech'
import { api } from '../../services/api'
import { fmtTime } from '../../utils/format'
import { Button, Notice, Async } from '../../components/common/ui'
import LangSwitch from '../../components/common/LangSwitch'

export default function Home() {
  const { t } = useTranslation()
  const { user, profile } = useAuth()
  const language = useSettings((s) => s.language)
  const tr = useTracker()
  const { speak, error: speechErr } = useSpeech()
  const frequent = useLoad(() => api.phrases({ language }).then((l) => l.filter((p) => (p.usage_count || 0) > 0).sort((a, b) => b.usage_count - a.usage_count).slice(0, 8)), [language])
  const recent = useLoad(() => api.messages({ patient_id: profile?.id, limit: 5 }), [profile?.id])
  const useIt = (p) => { speak(p.text, p.textLang); api.usePhrase(p.id).then(() => frequent.reload()).catch(() => {}) }
  const rows = [
    [t('home.camera'), t(`camera.status.${tr.status}`)],
    [t('home.eye'), tr.running ? (tr.faceFound ? t('home.eyeOn') : t('camera.status.noFace')) : t('home.eyeOff')],
    [t('home.calibration'), tr.calibrated ? t('home.calibrated') : t('home.notCalibrated')]
  ]
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-4xl sm:text-5xl font-extrabold">{t('home.greeting', { name: user?.full_name?.split(' ')[0] })}</h1>
        <LangSwitch gaze />
      </div>

      <section aria-label={t('home.status')} className="grid md:grid-cols-[1fr_auto] gap-4 items-start border-y-2 border-ink py-4">
        <dl className="grid sm:grid-cols-3 gap-x-6 gap-y-2">
          {rows.map(([k, v]) => <div key={k}><dt className="text-sm opacity-80">{k}</dt><dd className="font-bold">{v}</dd></div>)}
        </dl>
        <div className="flex gap-2">
          {tr.running
            ? <Button variant="ghost" gaze onClick={tr.stop}>{t('home.stopEye')}</Button>
            : <Button gaze loading={['requesting', 'loading'].includes(tr.status)} onClick={tr.start}><Eye className="h-5 w-5" aria-hidden />{t('home.startEye')}</Button>}
          {!tr.calibrated && <Link to="/patient/calibration" data-gaze className="inline-flex items-center min-h-[52px] px-4 rounded-dev border-2 border-ink font-bold">{t('home.calibrate')}</Link>}
        </div>
      </section>
      {['denied', 'nocamera', 'unsupported', 'error'].includes(tr.status) && <Notice kind="error"><Camera className="inline h-5 w-5 me-2" aria-hidden />{t(`camera.help.${tr.status}`)}</Notice>}
      {tr.running && <p className="opacity-80 max-w-prose">{t('home.limits')}</p>}

      <Link to="/patient/communicate" data-gaze className="block rounded-dev bg-forest text-paper border-2 border-forest px-6 py-8 text-3xl font-extrabold hover:bg-forest-dark">{t('home.compose')}</Link>

      <section aria-labelledby="fp">
        <h2 id="fp" className="text-2xl font-extrabold mb-3">{t('home.frequent')}</h2>
        <Async q={frequent}>
          {!frequent.data?.length ? <p className="opacity-80">{t('home.noFrequent')}</p> : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {frequent.data.map((p) => <button key={p.id} data-gaze onClick={() => useIt(p)} lang={p.textLang} className="min-h-[88px] rounded-dev border-2 border-ink bg-white px-3 text-xl font-bold hover:bg-forest-tint">{p.text}</button>)}
            </div>
          )}
        </Async>
        {speechErr && <Notice kind="warn" className="mt-3">{t(speechErr)}</Notice>}
      </section>

      <section aria-labelledby="rc">
        <h2 id="rc" className="text-2xl font-extrabold mb-3">{t('home.recent')}</h2>
        <Async q={recent}>
          {!recent.data?.length ? <p className="opacity-80">{t('home.noRecent')}</p> : (
            <ul className="divide-y-2 divide-line border-y-2 border-line">
              {recent.data.map((m) => <li key={m.id} className="py-3 flex justify-between gap-4"><span className="text-lg" lang={m.language}>{m.content}</span><time className="text-sm opacity-70 shrink-0">{fmtTime(m.created_at, language)}</time></li>)}
            </ul>
          )}
        </Async>
      </section>
    </div>
  )
}
