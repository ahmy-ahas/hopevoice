import { useEffect, useState } from 'react'
import { NavLink, Outlet, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Siren } from 'lucide-react'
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
  const { profile, token, logout, user } = useAuth()
  const care = useCare()
  const wsStatus = useSocketStatus()
  const [live, setLive] = useState(null)

  useEffect(() => { care.load() }, []) // eslint-disable-line
  useEffect(() => { if (profile?.id) socket.connect(`/ws/caregiver/${profile.id}`, token); return () => socket.disconnect() }, [profile?.id, token])
  useLiveEvents((e) => {
    if (e.type === 'emergency_alert') setLive(normAlert(e.data))
    if (e.type === 'patient_status') care.setOnline(e.data.patient_id, !!(e.data.online ?? e.data.connected))
  })

  const nav = [
    ['/caregiver', 'cg.dashboard', true],
    ['/caregiver/messages', 'cg.messages'],
    ['/caregiver/alerts', 'cg.alerts'],
    ['/caregiver/activity', 'cg.activity'],
    ['/caregiver/usage', 'nav.usage'],
    ['/caregiver/guidelines', 'nav.guidelines'],
    ['/caregiver/patients', 'cg.patients'],
    ['/caregiver/profile', 'cg.profile']
  ]

  return (
    <div className="min-h-screen bg-paper text-ink lg:grid lg:grid-cols-[260px_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 bg-paper border-2 border-ink p-3 rounded-dev font-bold shadow-dev">{t('common.skip')}</a>

      {/* Desktop Left Sidebar (lg and up) */}
      <aside className="bg-navy-dark text-paper border-e-4 border-ink hidden lg:flex flex-col justify-between p-6 sticky top-0 h-screen select-none">
        <div>
          <Link to="/" className="inline-block">
            <Wordmark className="text-3xl !text-paper" />
          </Link>
          <div className="h-1 w-10 bg-amber mt-2" aria-hidden />

          <nav aria-label={t('nav.main')} className="space-y-1.5 mt-8">
            {nav.map(([to, k, end]) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => `flex items-center min-h-[46px] px-4 rounded-dev font-bold transition-all text-sm ${
                  isActive
                    ? 'bg-navy text-paper border-s-[6px] border-amber shadow-dev-sm'
                    : 'text-paper/80 hover:bg-navy/60 hover:text-white'
                }`}
              >
                {t(k)}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom cluster: connection status, LangSwitch, Log out */}
        <div className="pt-6 border-t border-navy-line/30 space-y-3.5">
          <div className="flex items-center justify-between text-xs font-semibold text-navy-line">
            <span role="status">{t(`ws.${wsStatus}`)}</span>
            <span className={`w-2.5 h-2.5 rounded-full ${wsStatus === 'open' ? 'bg-forest' : 'bg-amber animate-pulse'}`} aria-hidden />
          </div>
          <div>
            <LangSwitch />
          </div>
          <Button size="sm" variant="ghost" onClick={() => logout()} className="w-full !bg-navy !text-paper !border-navy-line/40 hover:!bg-navy-dark shadow-dev-sm">
            {t('auth.logout')}
          </Button>
        </div>
      </aside>

      {/* Content Column */}
      <div className="flex flex-col min-w-0">
        {/* Mobile/Tablet Top Header */}
        <header className="lg:hidden border-b-2 border-ink bg-navy-dark text-paper sticky top-0 z-40">
          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <Wordmark className="text-xl !text-paper" />
            <div className="flex items-center gap-2">
              <LangSwitch />
              <Button size="sm" variant="ghost" onClick={() => logout()} className="!min-h-[38px] !px-3 !bg-navy !text-paper !border-navy-line/40 text-xs">
                {t('auth.logout')}
              </Button>
            </div>
          </div>
          {/* Horizontally scrollable nav */}
          <nav aria-label={t('nav.main')} className="flex overflow-x-auto px-2 py-1.5 gap-1.5 border-t border-navy-line/30">
            {nav.map(([to, k, end]) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => `px-3 py-1.5 whitespace-nowrap rounded-dev text-xs font-bold transition-all shrink-0 ${
                  isActive ? 'bg-navy text-paper border-b-2 border-amber' : 'text-paper/80 hover:bg-navy/40'
                }`}
              >
                {t(k)}
              </NavLink>
            ))}
          </nav>
        </header>

        {/* Desktop Page Header Strip */}
        <div className="border-b-2 border-line bg-white px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-xl sm:text-2xl font-extrabold text-navy tracking-tight">Caregiver Dashboard</h1>
          <div className="text-xs sm:text-sm font-semibold text-ink/75 flex items-center gap-2">
            <span>Signed in as: <strong className="text-navy font-bold">{user?.full_name || profile?.full_name || t('auth.caregiver')}</strong></span>
            <span>·</span>
            <span className="inline-flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${wsStatus === 'open' ? 'bg-forest' : 'bg-amber'}`} aria-hidden />
              <span>{t(`ws.${wsStatus}`)}</span>
            </span>
          </div>
        </div>

        <SessionBanner />

        {/* Live Alert Banner */}
        {live && (
          <div className="px-4 sm:px-6 pt-4">
            <div role="alert" className="rounded-dev border-2 border-alert bg-alert-tint p-4 shadow-dev-alert flex flex-wrap items-center gap-3 text-alert">
              <Siren className="h-6 w-6 shrink-0" aria-hidden />
              <span className="flex-1 font-extrabold text-base">
                {t('cg.newAlert', { name: live.patient_name || care.patients.find((p) => String(p.id) === String(live.patient_id))?.full_name || '' })}
              </span>
              <div className="flex items-center gap-4 text-sm font-bold">
                <Link to="/caregiver/alerts" onClick={() => setLive(null)} className="underline hover:text-ink">{t('cg.viewAlert')}</Link>
                <button onClick={() => setLive(null)} className="underline hover:text-ink">{t('common.dismiss')}</button>
              </div>
            </div>
          </div>
        )}

        {/* Main Routed Content */}
        <main id="main" className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
