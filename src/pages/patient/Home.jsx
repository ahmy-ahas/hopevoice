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
        <h1 className="text-4xl sm:text-5xl font-extrabold text-navy tracking-tight">{t('home.greeting', { name: user?.full_name?.split(' ')[0] })}</h1>
        <LangSwitch gaze />
      </div>

      <section aria-label={t('home.status')} className="grid md:grid-cols-[1fr_auto] gap-4 items-center bg-white rounded-dev border-2 border-ink p-4 sm:p-5 shadow-dev">
        <dl className="grid sm:grid-cols-3 gap-x-6 gap-y-3">
          {rows.map(([k, v]) => (
            <div key={k} className="border-s-2 border-navy-line/50 ps-3">
              <dt className="text-xs font-bold uppercase tracking-wider text-navy/70">{k}</dt>
              <dd className="font-extrabold text-lg text-ink mt-0.5">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-2 pt-2 md:pt-0 border-t-2 md:border-t-0 border-line">
          {tr.running
            ? <Button variant="ghost" gaze onClick={tr.stop}>{t('home.stopEye')}</Button>
            : <Button gaze loading={['requesting', 'loading'].includes(tr.status)} onClick={tr.start}><Eye className="h-5 w-5" aria-hidden />{t('home.startEye')}</Button>}
          {!tr.calibrated && <Link to="/patient/calibration" data-gaze className="inline-flex items-center min-h-[52px] px-4 rounded-dev border-2 border-ink bg-white font-bold keycap hover:bg-navy-tint transition-all">{t('home.calibrate')}</Link>}
        </div>
      </section>
      {['denied', 'nocamera', 'unsupported', 'error'].includes(tr.status) && <Notice kind="error"><Camera className="inline h-5 w-5 me-2" aria-hidden />{t(`camera.help.${tr.status}`)}</Notice>}
      {tr.running && <p className="opacity-80 max-w-prose text-sm">{t('home.limits')}</p>}

      <Link to="/patient/communicate" data-gaze className="block rounded-dev bg-navy text-paper border-2 border-navy px-6 py-8 text-3xl font-extrabold shadow-dev hover:bg-navy-dark active:translate-y-0.5 transition-all text-center sm:text-start">
        {t('home.compose')}
      </Link>

      <section aria-labelledby="fp" className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-5 bg-navy rounded-sm" aria-hidden />
          <h2 id="fp" className="text-2xl font-extrabold text-navy tracking-tight">{t('home.frequent')}</h2>
        </div>
        <Async q={frequent}>
          {!frequent.data?.length ? <p className="opacity-80">{t('home.noFrequent')}</p> : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {frequent.data.map((p) => (
                <button key={p.id} data-gaze onClick={() => useIt(p)} lang={p.textLang}
                  className="min-h-[88px] rounded-dev border-2 border-ink bg-white px-3 text-xl font-bold keycap hover:bg-navy-tint transition-all">{p.text}</button>
              ))}
            </div>
          )}
        </Async>
        {speechErr && <Notice kind="warn" className="mt-3">{t(speechErr)}</Notice>}
      </section>

      <section aria-labelledby="rc" className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-5 bg-navy rounded-sm" aria-hidden />
          <h2 id="rc" className="text-2xl font-extrabold text-navy tracking-tight">{t('home.recent')}</h2>
        </div>
        <Async q={recent}>
          {!recent.data?.length ? <p className="opacity-80">{t('home.noRecent')}</p> : (
            <ul className="divide-y-2 divide-line border-y-2 border-ink bg-white rounded-dev px-4 shadow-dev-sm">
              {recent.data.map((m) => <li key={m.id} className="py-3 flex justify-between gap-4"><span className="text-lg font-bold" lang={m.language}>{m.content}</span><time className="text-sm opacity-70 shrink-0 font-medium">{fmtTime(m.created_at, language)}</time></li>)}
            </ul>
          )}
        </Async>
      </section>
    </div>
  )
}
