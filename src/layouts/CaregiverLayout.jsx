import { useEffect, useState } from 'react'
import { NavLink, Outlet, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BellRing } from 'lucide-react'
import Wordmark from '../components/common/Wordmark'
import LangSwitch from '../components/common/LangSwitch'
import { useAuth } from '../store/auth'
import { useCare } from '../store/care'
import { socket } from '../services/websocket/socket'
import { useLiveEvents, useSocketStatus } from '../hooks/useLive'
import { normAlert } from '../services/api/normalize'
import { Button } from '../components/common/ui'
import SessionBanner from '../components/common/SessionBanner'

export default function CaregiverLayout() {
  const { t } = useTranslation()
  const { profile, token, logout } = useAuth()
  const care = useCare()
  const wsStatus = useSocketStatus()
  const [live, setLive] = useState(null)

  useEffect(() => { care.load() }, []) // eslint-disable-line
  useEffect(() => { if (profile?.id) socket.connect(`/ws/caregiver/${profile.id}`, token); return () => socket.disconnect() }, [profile?.id, token])
  useLiveEvents((e) => {
    if (e.type === 'emergency_alert') setLive(normAlert(e.data))
    if (e.type === 'patient_status') care.setOnline(e.data.patient_id, !!(e.data.online ?? e.data.connected))
  })

  const nav = [['/caregiver', 'cg.dashboard', true], ['/caregiver/messages', 'cg.messages'], ['/caregiver/alerts', 'cg.alerts'], ['/caregiver/activity', 'cg.activity'], ['/caregiver/usage', 'nav.usage'], ['/caregiver/guidelines', 'nav.guidelines'], ['/caregiver/patients', 'cg.patients'], ['/caregiver/profile', 'cg.profile']]
  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute bg-paper p-2">{t('common.skip')}</a>
      <header className="border-b-2 border-ink bg-white">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2">
          <Wordmark className="text-2xl" />
          <nav aria-label={t('nav.main')} className="flex flex-wrap gap-1 flex-1">
            {nav.map(([to, k, end]) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `px-3 min-h-[44px] inline-flex items-center rounded-dev font-bold ${isActive ? 'bg-forest text-paper' : 'hover:bg-forest-tint'}`}>{t(k)}</NavLink>)}
          </nav>
          <span className="text-sm opacity-80" role="status">{t(`ws.${wsStatus}`)}</span>
          <LangSwitch />
          <Button size="sm" variant="ghost" onClick={() => logout()}>{t('auth.logout')}</Button>
        </div>
      </header>
      <SessionBanner />
      {live && (
        <div role="alert" className="bg-alert text-white">
          <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center gap-3 font-bold">
            <BellRing className="h-6 w-6" aria-hidden /><span className="flex-1">{t('cg.newAlert', { name: live.patient_name || care.patients.find((p) => String(p.id) === String(live.patient_id))?.full_name || '' })}</span>
            <Link to="/caregiver/alerts" onClick={() => setLive(null)} className="underline">{t('cg.viewAlert')}</Link>
            <button onClick={() => setLive(null)} className="underline">{t('common.dismiss')}</button>
          </div>
        </div>
      )}
      <main id="main" className="max-w-6xl mx-auto px-4 py-6"><Outlet /></main>
    </div>
  )
}
