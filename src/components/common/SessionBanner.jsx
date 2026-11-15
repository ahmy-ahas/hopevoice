import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../store/auth'

// Tokens expire (default 30 min, no refresh endpoint). Warn before it happens.
export default function SessionBanner() {
  const { t } = useTranslation()
  const { expiresAt, logout } = useAuth()
  const [, tick] = useState(0)
  useEffect(() => { const i = setInterval(() => tick((n) => n + 1), 15000); return () => clearInterval(i) }, [])
  if (!expiresAt) return null
  const mins = Math.ceil((expiresAt - Date.now()) / 60000)
  if (mins > 5) return null
  return (
    <div role="status" className="bg-amber text-navy-dark border-b-2 border-navy-dark px-4 py-2 flex flex-wrap items-center gap-3 font-semibold">
      <span className="flex-1">{t('auth.sessionEnding', { m: Math.max(mins, 1) })}</span>
      <button data-gaze onClick={() => logout()} className="min-h-[44px] px-4 rounded-dev border-2 border-navy-dark bg-paper text-navy-dark font-bold shadow-dev-sm hover:bg-white transition-colors">{t('auth.loginAgain')}</button>
    </div>
  )
}
