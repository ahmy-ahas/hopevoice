import { useTranslation } from 'react-i18next'
import { useAuth } from '../../store/auth'
import { Button } from '../../components/common/ui'
import LangSwitch from '../../components/common/LangSwitch'

export default function Profile() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  return (
    <div className="space-y-6 max-w-xl bg-white p-6 sm:p-8 rounded-dev border-2 border-ink shadow-dev">
      <h1 className="text-3xl font-extrabold text-navy tracking-tight">{t('cg.profile')}</h1>
      <dl className="space-y-3 border-y-2 border-line py-4">
        <div>
          <dt className="text-xs font-bold uppercase tracking-wider text-navy/70">{t('auth.name')}</dt>
          <dd className="font-extrabold text-lg text-ink mt-0.5">{user?.full_name}</dd>
        </div>
        <div>
          <dt className="text-xs font-bold uppercase tracking-wider text-navy/70">{t('auth.email')}</dt>
          <dd className="font-bold text-lg latin text-ink mt-0.5">{user?.email}</dd>
        </div>
      </dl>
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-navy">{t('set.language')}</p>
        <LangSwitch />
      </div>
      <div className="pt-2">
        <Button variant="ghost" onClick={() => logout()}>{t('auth.logout')}</Button>
      </div>
    </div>
  )
}
