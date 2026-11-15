import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import AuthShell, { L } from './AuthShell'
import { Button, Field, Notice } from '../../components/common/ui'
import { api } from '../../services/api'
import { useSettings } from '../../store/settings'
import { errorMessage } from '../../services/api/client'

export default function Register() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const [f, setF] = useState({ full_name: '', email: '', password: '', confirm: '', role: 'patient', phone: '', date_of_birth: '', condition: '' })
  const [err, setErr] = useState({}), [busy, setBusy] = useState(false), [top, setTop] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    const v = {}
    if (f.full_name.trim().length < 2) v.full_name = t('val.required')
    if (!/^\S+@\S+\.\S+$/.test(f.email)) v.email = t('val.email')
    if (f.password.length < 8) v.password = t('val.password')
    if (f.confirm !== f.password) v.confirm = t('val.match')
    setErr(v); setTop('')
    if (Object.keys(v).length) return
    setBusy(true)
    const body = { full_name: f.full_name.trim(), email: f.email.trim(), password: f.password, role: f.role, preferred_language: useSettings.getState().language }
    if (f.role === 'patient') { const pi = {}; if (f.phone) pi.phone = f.phone; if (f.date_of_birth) pi.date_of_birth = f.date_of_birth; if (f.condition) pi.condition = f.condition; if (Object.keys(pi).length) body.profile_information = pi }
    try { await api.register(body); nav('/login', { state: { registered: true } }) }
    catch (e2) { setTop(errorMessage(e2)) } finally { setBusy(false) }
  }
  return (
    <AuthShell title={t('auth.register')} footer={<L to="/login">{t('auth.haveAccount')}</L>}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <fieldset><legend className="font-semibold mb-1">{t('auth.role')}</legend>
          <div className="grid grid-cols-2 gap-2">
            {['patient', 'caregiver'].map((r) => (
              <label key={r} className={`min-h-[52px] rounded-dev border-2 border-ink flex items-center justify-center font-bold cursor-pointer transition-all has-[:focus-visible]:outline has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-amber ${f.role === r ? 'bg-navy text-paper border-navy shadow-dev-sm' : 'bg-white hover:bg-navy-tint'}`}>
                <input type="radio" name="role" value={r} checked={f.role === r} onChange={set('role')} className="sr-only" />{t(`auth.${r}`)}
              </label>))}
          </div>
        </fieldset>
        <Field id="name" label={t('auth.name')} autoComplete="name" value={f.full_name} error={err.full_name} onChange={set('full_name')} />
        <Field id="email" label={t('auth.email')} type="email" autoComplete="email" value={f.email} error={err.email} onChange={set('email')} />
        <Field id="pw" label={t('auth.password')} type="password" autoComplete="new-password" value={f.password} error={err.password} onChange={set('password')} />
        <Field id="cf" label={t('auth.confirm')} type="password" autoComplete="new-password" value={f.confirm} error={err.confirm} onChange={set('confirm')} />
        {f.role === 'patient' ? (
          <div className="space-y-4 border-t-2 border-line pt-4">
            <p className="text-sm opacity-80">{t('auth.optional')}</p>
            <Field id="ph" label={t('auth.phone')} type="tel" value={f.phone} onChange={set('phone')} />
            <Field id="dob" label={t('auth.dob')} type="date" value={f.date_of_birth} onChange={set('date_of_birth')} />
            <Field id="cond" label={t('auth.condition')} value={f.condition} onChange={set('condition')} />
          </div>
        ) : <Notice>{t('auth.caregiverNote')}</Notice>}
        {top && <Notice kind="error">{top}</Notice>}
        <Button type="submit" size="lg" className="w-full" loading={busy}>{t('auth.register')}</Button>
      </form>
    </AuthShell>
  )
}
