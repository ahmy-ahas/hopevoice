import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../store/auth'
import { useCare } from '../../store/care'
import { useSettings } from '../../store/settings'
import { useLoad } from '../../hooks/useLoad'
import { actLabel } from '../../hooks/useFeed'
import { api } from '../../services/api'
import { fmtTime } from '../../utils/format'
import { Async, Notice, Select } from '../../components/common/ui'

const PERIODS = [7, 30, 90]

function Figure({ label, value, hint }) {
  return (
    <div className="py-4 pe-4">
      <dt className="text-sm opacity-80">{label}</dt>
      <dd className="text-4xl font-extrabold latin leading-tight">{value}</dd>
      {hint && <dd className="text-sm opacity-70">{hint}</dd>}
    </div>
  )
}

function Bars({ data, label, empty }) {
  const rows = Object.entries(data || {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])
  const total = rows.reduce((a, [, n]) => a + n, 0)
  if (!rows.length) return <p className="opacity-80">{empty}</p>
  return (
    <ul className="space-y-3">
      {rows.map(([k, n]) => (
        <li key={k}>
          <div className="flex justify-between font-semibold"><span>{label(k)}</span><span className="latin">{n}</span></div>
          <div className="h-3 bg-line rounded-sm" aria-hidden><div className="h-3 bg-forest rounded-sm" style={{ width: `${(n / total) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}

function DayChart({ series, days }) {
  const { t } = useTranslation()
  const max = Math.max(1, ...series.map((d) => d.total))
  const sum = series.reduce((a, d) => a + d.total, 0)
  if (!sum) return <p className="opacity-80">{t('usage.noActivity')}</p>
  const peak = series.reduce((a, d) => (d.total > a.total ? d : a), series[0])
  return (
    <figure>
      <div role="img" aria-label={t('usage.chartLabel', { n: days })} className="flex items-end gap-px h-40 border-b-2 border-ink">
        {series.map((d) => <div key={d.date} title={`${d.date}: ${d.total}`} className={d.total ? 'flex-1 bg-forest' : 'flex-1 bg-line'} style={{ height: `${d.total ? Math.max(6, (d.total / max) * 100) : 2}%` }} />)}
      </div>
      <figcaption className="flex justify-between text-sm mt-1 latin"><span>{series[0].date}</span><span>{series[series.length - 1].date}</span></figcaption>
      <p className="text-sm mt-2">{t('usage.peak', { d: peak.date, n: peak.total })}</p>
      <table className="sr-only">
        <caption>{t('usage.chartLabel', { n: days })}</caption>
        <thead><tr><th>{t('cg.date')}</th><th>{t('usage.total')}</th></tr></thead>
        <tbody>{series.map((d) => <tr key={d.date}><td>{d.date}</td><td>{d.total}</td></tr>)}</tbody>
      </table>
    </figure>
  )
}

export default function Usage() {
  const { t } = useTranslation()
  const user = useAuth((s) => s.user)
  const lang = useSettings((s) => s.language)
  const patients = useCare((s) => s.patients)
  const isCg = user?.role === 'caregiver'
  const [days, setDays] = useState(30)
  const [pid, setPid] = useState('')
  const q = useLoad(() => {
    const params = { days, tz_offset: -new Date().getTimezoneOffset(), ...(pid ? { patient_id: pid } : {}) }
    return Promise.all([api.usageSummary(params), api.usageTimeline(params)]).then(([summary, timeline]) => ({ summary, timeline }))
  }, [days, pid])

  const dur = (s) => (s == null ? '—' : s < 60 ? t('usage.durSec', { n: Math.round(s) }) : s < 3600 ? t('usage.durMin', { n: Math.round(s / 60) }) : t('usage.durHour', { h: Math.floor(s / 3600), m: Math.round((s % 3600) / 60) }))
  const fmt = (iso) => fmtTime(iso, lang)
  const S = q.data?.summary

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold">{t(`usage.title.${user?.role}`)}</h1>
          <p className="mt-1 max-w-prose">{t('usage.intro', { n: days })}</p>
          {S && <p className="text-sm opacity-80 mt-1">{t('usage.memberSince', { d: fmt(S.member_since) })} · {S.last_activity_at ? t('usage.lastActivity', { d: fmt(S.last_activity_at) }) : t('usage.never')}</p>}
        </div>
        <Link to={`/${user?.role}`} data-gaze className="inline-flex items-center min-h-[52px] px-5 rounded-dev bg-forest text-paper border-2 border-forest font-bold hover:bg-forest-dark">{t(`usage.continue.${user?.role}`)}</Link>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div role="group" aria-label={t('usage.period')} className="inline-flex rounded-dev border-2 border-ink overflow-hidden">
          {PERIODS.map((n) => <button key={n} data-gaze onClick={() => setDays(n)} aria-pressed={days === n} className={`min-h-[44px] px-4 font-bold ${days === n ? 'bg-forest text-paper' : 'bg-paper'}`}>{t('usage.days', { n })}</button>)}
        </div>
        {isCg && patients.length > 1 && <div className="min-w-[220px]"><Select id="up" label={t('usage.patientFilter')} value={pid} onChange={setPid} options={[{ value: '', label: t('usage.allPatients') }, ...patients.map((p) => ({ value: String(p.id), label: p.full_name }))]} /></div>}
      </div>

      <Async q={q}>
        {S && (
          <>
            <dl className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 border-y-2 border-ink">
              <Figure label={t(`usage.messages.${S.scope}`)} value={S.messages.total} hint={t('usage.avgWords', { n: S.messages.avg_words })} />
              <Figure label={t('usage.phraseUses')} value={S.phrase_uses} />
              {isCg
                ? <Figure label={t('usage.ackByYou')} value={S.alerts_acknowledged_by_you} hint={t('usage.ofAlerts', { n: S.alerts.total })} />
                : <Figure label={t('usage.alertsRaised')} value={S.alerts.total} hint={S.alerts.avg_response_seconds != null ? `${t('usage.alertAvg')}: ${dur(S.alerts.avg_response_seconds)}` : null} />}
              {isCg
                ? <Figure label={t('usage.patientsCount')} value={S.patients_count} />
                : <Figure label={t('usage.accepted')} value={S.predictions.acceptance_rate == null ? '—' : `${Math.round(S.predictions.acceptance_rate * 100)}%`} hint={t('usage.acceptedHint', { s: S.predictions.selected, r: S.predictions.requested })} />}
            </dl>

            <section aria-labelledby="u-act">
              <h2 id="u-act" className="text-xl font-extrabold">{t('usage.activity')}</h2>
              <p className="text-sm opacity-80 mb-3">{t('usage.activityDesc')}</p>
              <DayChart series={q.data.timeline.series} days={days} />
            </section>

            <div className="grid md:grid-cols-2 gap-x-10 gap-y-8">
              <section aria-labelledby="u-src">
                <h2 id="u-src" className="text-xl font-extrabold mb-3">{t('usage.howWritten')}</h2>
                <Bars data={S.messages.by_source} label={(k) => t(`src.${k}`, { defaultValue: k })} empty={t('usage.noMessages')} />
              </section>
              <section aria-labelledby="u-lang">
                <h2 id="u-lang" className="text-xl font-extrabold mb-3">{t('usage.languages')}</h2>
                <Bars data={S.messages.by_language} label={(k) => t(`lang.${k}`, { defaultValue: k })} empty={t('usage.noMessages')} />
              </section>

              <section aria-labelledby="u-al">
                <h2 id="u-al" className="text-xl font-extrabold mb-3">{t('usage.alertsTitle')}</h2>
                <dl className="grid grid-cols-2 gap-y-2">
                  {[['usage.alertTotal', S.alerts.total], ['usage.alertAck', S.alerts.acknowledged], ['usage.alertOpen', S.alerts.open], ['usage.alertFailed', S.alerts.failed]].map(([k, v]) => <div key={k}><dt className="text-sm opacity-80">{t(k)}</dt><dd className="text-2xl font-extrabold latin">{v}</dd></div>)}
                </dl>
                <p className="mt-2 font-semibold">{t(isCg ? 'usage.alertAvgYou' : 'usage.alertAvg')}: <span className="latin">{dur(S.alerts.avg_response_seconds)}</span></p>
              </section>

              {!isCg ? (
                <>
                  <section aria-labelledby="u-top">
                    <h2 id="u-top" className="text-xl font-extrabold mb-3">{t('usage.topPhrases')}</h2>
                    {!S.top_phrases.length ? <p className="opacity-80">{t('usage.noPhrases')}</p> : (
                      <ol className="divide-y-2 divide-line border-y-2 border-line">
                        {S.top_phrases.map((p) => <li key={p.id} className="py-2 flex justify-between gap-3"><span lang={lang === 'ur' && p.text_ur ? 'ur' : 'en'} className="font-semibold">{(lang === 'ur' ? p.text_ur || p.text_en : p.text_en || p.text_ur)}</span><span className="shrink-0 opacity-80">{t('usage.uses', { n: p.uses })}</span></li>)}
                      </ol>)}
                  </section>
                  <section aria-labelledby="u-cal">
                    <h2 id="u-cal" className="text-xl font-extrabold mb-3">{t('usage.calibration')}</h2>
                    {S.calibration?.count ? (
                      <dl className="space-y-1">
                        <div className="flex justify-between"><dt>{t('usage.calCount')}</dt><dd className="font-bold latin">{S.calibration.count}</dd></div>
                        <div className="flex justify-between"><dt>{t('usage.calLast')}</dt><dd className="font-bold">{fmt(S.calibration.last_calibrated_at)}</dd></div>
                      </dl>) : <p className="opacity-80">{t('usage.calNever')}</p>}
                    <p className="mt-2 text-sm">{t('usage.caregivers')}: <strong className="latin">{S.caregivers_connected}</strong></p>
                  </section>
                </>
              ) : (
                <section aria-labelledby="u-pp" className="md:col-span-2">
                  <h2 id="u-pp" className="text-xl font-extrabold mb-3">{t('usage.perPatient')}</h2>
                  {!S.patients.length ? <p className="opacity-80">{t('cg.noPatient')}</p> : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-start border-y-2 border-ink">
                        <thead><tr className="text-sm"><th className="py-2 text-start">{t('usage.colPatient')}</th><th className="text-start">{t('usage.colMessages')}</th><th className="text-start">{t('usage.colAlerts')}</th><th className="text-start">{t('usage.colAck')}</th><th className="text-start">{t('usage.colLast')}</th></tr></thead>
                        <tbody className="divide-y divide-line">{S.patients.map((p) => <tr key={p.patient_id}><td className="py-2 font-bold">{p.full_name}</td><td className="latin">{p.messages}</td><td className="latin">{p.alerts}</td><td className="latin">{p.acknowledged}</td><td className="text-sm">{p.last_activity_at ? fmt(p.last_activity_at) : '—'}</td></tr>)}</tbody>
                      </table>
                    </div>)}
                </section>
              )}
            </div>

            {Object.keys(S.emotion_events).length > 0 && (
              <section aria-labelledby="u-emo">
                <h2 id="u-emo" className="text-xl font-extrabold mb-1">{t('usage.emotions')}</h2>
                <p className="text-sm opacity-80 mb-3">{t('usage.emotionsNote')}</p>
                <Bars data={S.emotion_events} label={(k) => t(`emo.${k}`, { defaultValue: k })} empty="" />
              </section>
            )}

            <section aria-labelledby="u-rec">
              <h2 id="u-rec" className="text-xl font-extrabold mb-3">{t('usage.recent')}</h2>
              {!S.recent_activity.length ? <p className="opacity-80">{t('cg.noActivity')}</p> : (
                <ul className="divide-y divide-line border-y-2 border-line">
                  {S.recent_activity.map((a, i) => <li key={i} className="py-2 flex justify-between gap-4"><span>{actLabel({ type: a.activity_type, detail: a.description })}</span><time className="text-sm opacity-70 shrink-0">{fmt(a.created_at)}</time></li>)}
                </ul>)}
            </section>

            <Notice>
              <strong>{t('usage.about')}</strong> {t('usage.aboutText')}
            </Notice>
          </>
        )}
      </Async>
    </div>
  )
}
