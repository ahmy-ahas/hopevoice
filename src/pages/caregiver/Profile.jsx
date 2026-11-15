import { useTranslation } from 'react-i18next'
import { useAuth } from '../../store/auth'
import { Button } from '../../components/common/ui'
import LangSwitch from '../../components/common/LangSwitch'

export default function Profile() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  return (
    <div className="space-y-6 max-w-xl">
      <h1 className="text-3xl font-extrabold">{t('cg.profile')}</h1>
      <dl className="space-y-2"><div><dt className="text-sm opacity-80">{t('auth.name')}</dt><dd className="font-bold text-lg">{user?.full_name}</dd></div><div><dt className="text-sm opacity-80">{t('auth.email')}</dt><dd className="font-bold text-lg latin">{user?.email}</dd></div></dl>
      <div><p className="font-semibold mb-2">{t('set.language')}</p><LangSwitch /></div>
      <Button variant="ghost" onClick={() => logout()}>{t('auth.logout')}</Button>
    </div>
  )
}
