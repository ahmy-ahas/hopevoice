import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import PatientGate from '../../components/caregiver/PatientBar'
import { Async, Notice } from '../../components/common/ui'
import { useFeed, isAck, actLabel } from '../../hooks/useFeed'
import { useCare } from '../../store/care'
import { api } from '../../services/api'
import { fmtTime } from '../../utils/format'
import { useSettings } from '../../store/settings'

function Block({ title, to, children, className = '' }) {
  const { t } = useTranslation()
  return (
    <section className={`bg-white rounded-dev border-2 border-ink p-5 shadow-dev flex flex-col justify-between ${className}`}>
      <div>
        <div className="flex justify-between items-baseline pb-2.5 mb-3 border-b-2 border-line">
          <h2 className="text-xs font-bold uppercase tracking-wider text-navy">{title}</h2>
          {to && <Link to={to} className="text-xs font-bold text-navy hover:text-navy-dark underline">{t('common.viewAll')}</Link>}
        </div>
        {children}
      </div>
    </section>
  )
}

function Body() {
  const { t } = useTranslation()
  const lang = useSettings((s) => s.language)
  const p = useCare((s) => s.selected())
  const online = useCare((s) => s.online[p?.id])
  const msgs = useFeed(api.messages, 'messages', 20), alerts = useFeed(api.alerts, 'alerts', 20), acts = useFeed(api.activity, 'activity', 20)
  const m = msgs.data?.[0], a = alerts.data?.[0]

  return (
    <div className="space-y-6">
      {/* 3-card top grid */}
      <div className="grid md:grid-cols-3 gap-6">
        {/* Patient Card */}
        <Block title={t('cg.patient')} to="/caregiver/patients">
          <div className="space-y-1">
            <h3 className="text-2xl font-extrabold text-navy tracking-tight">{p?.full_name}</h3>
            {p?.condition ? (
              <p className="text-sm font-semibold opacity-75">{p.condition}</p>
            ) : (
              <p className="text-sm opacity-50 italic">Standard profile</p>
            )}
            <div className="pt-3 flex items-center gap-2 text-xs font-bold">
              <span className={`w-2 h-2 rounded-full ${online === undefined ? 'bg-ink/40' : online ? 'bg-forest animate-pulse' : 'bg-ink/40'}`} aria-hidden />
              <span className={online ? 'text-forest-dark' : 'text-ink/70'}>
                {online === undefined ? t('cg.statusUnknown') : online ? t('cg.online') : t('cg.offline')}
              </span>
            </div>
          </div>
        </Block>

        {/* Latest Message Card */}
        <Block title={t('cg.latestMessage')} to="/caregiver/messages">
          <Async q={msgs}>
            {m ? (
              <div className="space-y-2">
                <p className="text-xl font-bold text-ink leading-snug line-clamp-2" lang={m.language}>{m.content}</p>
                <p className="text-xs opacity-70 font-semibold">{fmtTime(m.created_at, lang)} · {t(`lang.${m.language}`, { defaultValue: m.language })}</p>
              </div>
            ) : (
              <p className="opacity-80 text-sm">{t('cg.noMessages')}</p>
            )}
          </Async>
        </Block>

        {/* Latest Alert Card */}
        <Block title={t('cg.latestAlert')} to="/caregiver/alerts">
          <Async q={alerts}>
            {a ? (
              <Notice kind={isAck(a) ? 'ok' : 'error'} className="!p-3">
                <div className="text-sm">
                  <strong>{t(`alertStatus.${a.status}`, { defaultValue: a.status })}</strong>
                  <div className="opacity-80 text-xs mt-0.5">{fmtTime(a.created_at, lang)}</div>
                </div>
              </Notice>
            ) : (
              <p className="opacity-80 text-sm">{t('cg.noAlerts')}</p>
            )}
          </Async>
        </Block>
      </div>

      {/* Ruled Recent Activity Table */}
      <Block title={t('cg.recentActivity')} to="/caregiver/activity">
        <Async q={acts}>
          {!acts.data?.length ? (
            <p className="opacity-80 text-sm py-2">{t('cg.noActivity')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead>
                  <tr className="border-b-2 border-line text-navy font-bold text-xs uppercase tracking-wider">
                    <th className="py-2 text-start w-32">Time</th>
                    <th className="py-2 text-start">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {acts.data.slice(0, 6).map((x) => (
                    <tr key={x.id ?? x.created_at} className="hover:bg-paper/40 transition-colors">
                      <td className="py-2.5 font-medium opacity-70 text-xs whitespace-nowrap">{fmtTime(x.created_at, lang)}</td>
                      <td className="py-2.5 font-bold text-ink">{actLabel(x)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Async>
      </Block>
    </div>
  )
}

export default function Dashboard() {
  return <PatientGate><Body /></PatientGate>
}
