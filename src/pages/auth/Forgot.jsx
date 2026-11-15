import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import AuthShell, { L } from './AuthShell'
import { Button, Field, Notice } from '../../components/common/ui'
import { api } from '../../services/api'
import { errorMessage } from '../../services/api/client'

export default function Forgot() {
  const { t } = useTranslation()
  const [email, setEmail] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState(null), [top, setTop] = useState('')
  const submit = async (e) => {
    e.preventDefault(); setTop('')
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr(t('val.email'))
    setErr(''); setBusy(true)
    try { setDone(await api.forgot(email.trim()) || {}) } catch (e2) { setTop(errorMessage(e2)) } finally { setBusy(false) }
  }
  return (
    <AuthShell title={t('auth.forgotTitle')} footer={<L to="/login">{t('auth.backToLogin')}</L>}>
      {done ? (<div className="space-y-4"><Notice kind="ok">{t('auth.forgotSent')}</Notice>{(done.reset_token || done.token) && <Notice kind="warn">{t('auth.devReset')} <Link className="font-bold underline" to={`/reset-password?token=${encodeURIComponent(done.reset_token || done.token)}`}>{t('auth.devResetLink')}</Link></Notice>}</div>) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <p>{t('auth.forgotHelp')}</p>
          <Field id="email" label={t('auth.email')} type="email" value={email} error={err} onChange={(e) => setEmail(e.target.value)} />
          {top && <Notice kind="error">{top}</Notice>}
          <Button type="submit" size="lg" className="w-full" loading={busy}>{t('auth.sendLink')}</Button>
        </form>)}
    </AuthShell>
  )
}
