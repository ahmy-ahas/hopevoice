import { useEffect, useRef } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BarChart3, Home, Keyboard, MessageSquareText, Settings } from 'lucide-react'
import { TrackerProvider, useTracker } from '../components/camera/TrackerProvider'
import GazeChip from '../components/camera/GazeChip'
import EmergencyButton from '../components/patient/EmergencyButton'
import Wordmark from '../components/common/Wordmark'
import { useAuth } from '../store/auth'
import { useSettings } from '../store/settings'
import { socket } from '../services/websocket/socket'
import { api } from '../services/api'
import { useSocketStatus } from '../hooks/useLive'
import { latestCalibration, calModel } from '../utils/calibration'
import SessionBanner from '../components/common/SessionBanner'

function Background() {
  const { setModel, expression, getExprScore } = useTracker()
  const patientId = useAuth((s) => s.profile?.id)
  const emotionEnabled = useSettings((s) => s.emotionEnabled)
  const last = useRef({})
  useEffect(() => { api.calibration().then((d) => { const m = calModel(latestCalibration(d)); if (m) setModel(m) }).catch(() => {}) }, [setModel])
  // Report stable, supported expressions. Neutral / unknown are never sent.
  useEffect(() => {
    if (!emotionEnabled || !['happy', 'sad', 'angry'].includes(expression)) return
    if (Date.now() - (last.current[expression] || 0) < 30000) return
    last.current[expression] = Date.now()
    api.sendEmotion({ patient_id: patientId, expression, confidence: Number(getExprScore().toFixed(2)) }).catch(() => {})
  }, [expression, emotionEnabled, patientId, getExprScore])
  return null
}

export default function PatientLayout() {
  const { t } = useTranslation()
  const { profile, token, user } = useAuth()
  const wsStatus = useSocketStatus()
  useEffect(() => { if (profile?.id) socket.connect(`/ws/patient/${profile.id}`, token); return () => socket.disconnect() }, [profile?.id, token])
  const nav = [['/patient', Home, 'nav.home', true], ['/patient/communicate', Keyboard, 'nav.communicate'], ['/patient/phrases', MessageSquareText, 'nav.phrases'], ['/patient/usage', BarChart3, 'nav.usage'], ['/patient/settings', Settings, 'nav.settings']]
  return (
    <TrackerProvider>
      <Background />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 bg-paper p-2">{t('common.skip')}</a>
      <header className="px-4 py-3 border-b-2 border-line bg-paper flex flex-wrap items-center gap-3 sm:gap-4 pe-36 sm:pe-40">
        <Wordmark className="text-2xl" />
        {user?.full_name && (
          <div className="hidden sm:inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-navy bg-white px-3 py-1.5 rounded-dev border-2 border-ink shadow-dev-sm">
            <span className="opacity-70 font-medium">Patient:</span>
            <span>{user.full_name}</span>
          </div>
        )}
        <span className="text-xs sm:text-sm font-semibold opacity-80" role="status">{t(`ws.${wsStatus}`)}</span>
        <div className="ms-auto flex items-center gap-2">
          <GazeChip />
          <NavLink to="/patient/guidelines" data-gaze className="min-h-[44px] px-4 inline-flex items-center rounded-dev border-2 border-ink font-bold bg-white text-ink shadow-dev-sm hover:bg-navy-tint transition-all">{t('nav.guidelines')}</NavLink>
        </div>
      </header>
      <SessionBanner />
      <main id="main" className="px-4 pb-48 pt-4 max-w-6xl mx-auto"><Outlet /></main>
      <nav aria-label={t('nav.main')} className="fixed bottom-0 inset-x-0 z-30 bg-paper/95 backdrop-blur-sm border-t-4 border-ink p-2 sm:p-3">
        <div className="max-w-6xl mx-auto flex gap-2 sm:gap-3 items-stretch">
          <div className="grid grid-cols-5 gap-2 sm:gap-3 flex-1">
            {nav.map(([to, Icon, k, end]) => (
              <NavLink key={to} to={to} end={end} data-gaze className={({ isActive }) => `min-h-[80px] rounded-dev border-2 border-ink flex flex-col items-center justify-center gap-1 font-bold keycap transition-all ${isActive ? 'bg-navy text-paper border-navy' : 'bg-white text-ink hover:bg-navy-tint'}`}>
                <Icon className="h-6 w-6" aria-hidden /><span className="text-xs sm:text-sm md:text-base">{t(k)}</span>
              </NavLink>
            ))}
          </div>
          <EmergencyButton compact />
        </div>
      </nav>
    </TrackerProvider>
  )
}
