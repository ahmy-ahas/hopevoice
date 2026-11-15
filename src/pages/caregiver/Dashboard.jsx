import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import PatientGate from '../../components/caregiver/PatientBar'
import { Async, Notice } from '../../components/common/ui'
import { useFeed, isAck, actLabel } from '../../hooks/useFeed'
import { useCare } from '../../store/care'
import { api } from '../../services/api'
import { fmtTime } from '../../utils/format'
import { useSettings } from '../../store/settings'

function Block({ title, to, children }) {
  const { t } = useTranslation()
  return <section className="border-t-4 border-ink pt-3"><div className="flex justify-between items-baseline mb-2"><h2 className="text-xl font-extrabold">{title}</h2><Link to={to} className="text-sm font-bold underline">{t('common.viewAll')}</Link></div>{children}</section>
}

function Body() {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.language)
  const p = useCare((s) => s.selected())
  const msgs = useFeed(api.messages, 'messages', 20), alerts = useFeed(api.alerts, 'alerts', 20), acts = useFeed(api.activity, 'activity', 20)
  const m = msgs.data?.[0], a = alerts.data?.[0]
  return (
    <div className="grid md:grid-cols-2 gap-x-10 gap-y-8">
      <div className="md:col-span-2"><h1 className="text-3xl font-extrabold">{p?.full_name}</h1>{p?.condition && <p className="opacity-80">{p.condition}</p>}</div>
      <Block title={t('cg.latestMessage')} to="/caregiver/messages">
        <Async q={msgs}>{m ? <><p className="text-2xl font-bold" lang={m.language}>{m.content}</p><p className="text-sm opacity-70">{fmtTime(m.created_at, lang)} · {t(`lang.${m.language}`, { defaultValue: m.language })}</p></> : <p className="opacity-80">{t('cg.noMessages')}</p>}</Async>
      </Block>
      <Block title={t('cg.latestAlert')} to="/caregiver/alerts">
        <Async q={alerts}>{a ? <Notice kind={isAck(a) ? 'ok' : 'error'}><strong>{t(`alertStatus.${a.status}`, { defaultValue: a.status })}</strong> · {fmtTime(a.created_at, lang)}</Notice> : <p className="opacity-80">{t('cg.noAlerts')}</p>}</Async>
      </Block>
      <div className="md:col-span-2"><Block title={t('cg.recentActivity')} to="/caregiver/activity">
        <Async q={acts}>{!acts.data?.length ? <p className="opacity-80">{t('cg.noActivity')}</p> : <ul className="divide-y divide-line">{acts.data.slice(0, 6).map((x) => <li key={x.id ?? x.created_at} className="py-2 flex justify-between gap-4"><span>{actLabel(x)}</span><time className="text-sm opacity-70">{fmtTime(x.created_at, lang)}</time></li>)}</ul>}</Async>
      </Block></div>
    </div>
  )
}
export default function Dashboard() { return <PatientGate><Body /></PatientGate> }
