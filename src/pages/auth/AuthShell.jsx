import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Wordmark from '../../components/common/Wordmark'
import LangSwitch from '../../components/common/LangSwitch'

export default function AuthShell({ title, children, footer }) {
  const { t } = useTranslation()
  return (
    <div className="min-h-screen grid lg:grid-cols-[2fr_3fr]">
      <aside className="bg-forest text-paper p-8 hidden lg:flex flex-col justify-between">
        <Wordmark className="text-4xl !text-paper" />
        <p className="text-3xl font-extrabold leading-snug max-w-md">{t('auth.tagline')}</p>
      </aside>
      <main className="p-6 sm:p-10 flex flex-col">
        <div className="flex justify-between items-center mb-8"><Link to="/" className="lg:hidden"><Wordmark className="text-2xl" /></Link><span className="ms-auto"><LangSwitch /></span></div>
        <div className="w-full max-w-md m-auto space-y-6">
          <h1 className="text-3xl font-extrabold">{title}</h1>
          {children}
          <div className="text-sm space-x-4 rtl:space-x-reverse">{footer}</div>
        </div>
      </main>
    </div>
  )
}
export const L = ({ to, children }) => <Link to={to} className="font-bold underline">{children}</Link>
