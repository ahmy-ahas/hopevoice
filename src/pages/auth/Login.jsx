import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import AuthShell, { L } from './AuthShell'
import { Button, Field, Notice } from '../../components/common/ui'
import { useAuth } from '../../store/auth'
import { errorMessage } from '../../services/api/client'

export default function Login() {
  const { t } = useTranslation()
  const nav = useNavigate(), loc = useLocation()
  const { login, expired } = useAuth()
  const [f, setF] = useState({ email: '', password: '' })
  const [err, setErr] = useState({}), [busy, setBusy] = useState(false), [top, setTop] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    const v = {}
    if (!/^\S+@\S+\.\S+$/.test(f.email)) v.email = t('val.email')
    if (!f.password) v.password = t('val.required')
    setErr(v); setTop('')
    if (Object.keys(v).length) return
    setBusy(true)
    try { const u = await login(f.email.trim(), f.password); nav(loc.state?.from?.startsWith(`/${u.role}`) ? loc.state.from : `/${u.role}/guidelines`, { replace: true }) }
    catch (e2) { setTop(e2?.response?.status === 401 || e2?.response?.status === 400 ? t('auth.badCredentials') : errorMessage(e2)) }
    finally { setBusy(false) }
  }
  return (
    <AuthShell title={t('auth.login')} footer={<><L to="/register">{t('auth.createAccount')}</L><L to="/forgot-password">{t('auth.forgot')}</L></>}>
      {expired && <Notice kind="warn">{t('auth.expired')}</Notice>}
      {loc.state?.registered && <Notice kind="ok">{t('auth.registered')}</Notice>}
      {loc.state?.reset && <Notice kind="ok">{t('auth.resetDone')}</Notice>}
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field id="email" label={t('auth.email')} type="email" autoComplete="email" value={f.email} error={err.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <Field id="pw" label={t('auth.password')} type="password" autoComplete="current-password" value={f.password} error={err.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        {top && <Notice kind="error">{top}</Notice>}
        <Button type="submit" size="lg" className="w-full" loading={busy}>{t('auth.login')}</Button>
      </form>
    </AuthShell>
  )
}
