import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Wordmark from '../../components/common/Wordmark'
import LangSwitch from '../../components/common/LangSwitch'

export default function AuthShell({ title, children, footer }) {
  const { t } = useTranslation()
  return (
    <div className="min-h-screen grid lg:grid-cols-[2fr_3fr] bg-paper">
      <aside className="bg-navy-dark text-paper p-10 hidden lg:flex flex-col justify-between border-e-4 border-ink relative overflow-hidden">
        <div className="z-10">
          <Link to="/" className="inline-block mb-4">
            <Wordmark className="text-4xl !text-paper" />
          </Link>
          <div className="h-1 w-12 bg-amber mt-2" aria-hidden />
        </div>
        <div className="z-10 space-y-4">
          <p className="font-display text-3xl font-extrabold leading-snug max-w-md text-paper">
            {t('auth.tagline')}
          </p>
          <p className="text-sm text-navy-line max-w-sm">
            Assistive eye-control communication with real-time speech synthesis and caregiver alerts.
          </p>
        </div>
        <div className="z-10 pt-6 border-t border-navy-line/30 text-xs text-navy-line">
          HopeVoice Assistive Instrument · COMSATS
        </div>
      </aside>
      <main className="p-6 sm:p-12 flex flex-col justify-between">
        <div className="flex justify-between items-center mb-8">
          <Link to="/" className="lg:hidden"><Wordmark className="text-2xl" /></Link>
          <span className="ms-auto"><LangSwitch /></span>
        </div>
        <div className="w-full max-w-md mx-auto my-auto bg-white rounded-dev border-2 border-ink p-6 sm:p-8 shadow-dev space-y-6">
          <h1 className="text-3xl font-extrabold tracking-tight text-navy">{title}</h1>
          {children}
          <div className="text-sm pt-4 border-t-2 border-line space-x-4 rtl:space-x-reverse">{footer}</div>
        </div>
        <div className="text-center text-xs text-ink/60 mt-8">
          © 2026 HopeVoice
        </div>
      </main>
    </div>
  )
}
export const L = ({ to, children }) => <Link to={to} className="font-bold text-navy hover:text-navy-dark underline">{children}</Link>
