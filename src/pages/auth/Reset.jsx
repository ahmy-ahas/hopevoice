import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import AuthShell, { L } from './AuthShell'
import { Button, Field, Notice } from '../../components/common/ui'
import { api } from '../../services/api'
import { errorMessage } from '../../services/api/client'

export default function Reset() {
  const { t } = useTranslation()
  const nav = useNavigate(), [q] = useSearchParams()
  const token = q.get('token') || ''
  const [f, setF] = useState({ password: '', confirm: '' }), [err, setErr] = useState({}), [busy, setBusy] = useState(false), [top, setTop] = useState('')
  const submit = async (e) => {
    e.preventDefault(); setTop('')
    const v = {}
    if (f.password.length < 8) v.password = t('val.password')
    if (f.confirm !== f.password) v.confirm = t('val.match')
    setErr(v); if (Object.keys(v).length) return
    setBusy(true)
    try { await api.reset(token, f.password); nav('/login', { state: { reset: true } }) } catch (e2) { setTop(errorMessage(e2)) } finally { setBusy(false) }
  }
  return (
    <AuthShell title={t('auth.resetTitle')} footer={<L to="/login">{t('auth.backToLogin')}</L>}>
      {!token ? <Notice kind="error">{t('auth.noToken')}</Notice> : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <Field id="pw" label={t('auth.newPassword')} type="password" autoComplete="new-password" value={f.password} error={err.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          <Field id="cf" label={t('auth.confirm')} type="password" autoComplete="new-password" value={f.confirm} error={err.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} />
          {top && <Notice kind="error">{top}</Notice>}
          <Button type="submit" size="lg" className="w-full" loading={busy}>{t('auth.resetBtn')}</Button>
        </form>)}
    </AuthShell>
  )
}
