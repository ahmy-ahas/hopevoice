import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

const V = {
  primary: 'bg-forest text-paper border-forest hover:bg-forest-dark',
  ghost: 'bg-paper text-ink border-ink hover:bg-forest-tint',
  accent: 'bg-amber text-ink border-ink hover:brightness-95',
  danger: 'bg-alert text-white border-alert hover:brightness-90'
}
const S = { md: 'min-h-[52px] px-5 text-base', lg: 'min-h-[80px] px-6 text-xl', sm: 'min-h-[44px] px-4 text-sm' }

// `gaze` makes the control selectable with eye control (dwell / blink).
export function Button({ variant = 'primary', size = 'md', gaze, loading, className = '', children, ...p }) {
  return (
    <button {...(gaze ? { 'data-gaze': true } : {})} disabled={p.disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-dev border-2 font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${V[variant]} ${S[size]} ${className}`} {...p}>
      {loading && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

export function Field({ label, error, hint, id, children, ...p }) {
  return (
    <div>
      <label htmlFor={id} className="block font-semibold mb-1">{label}</label>
      {children || <input id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} className={`w-full min-h-[52px] rounded-dev border-2 bg-white px-4 text-base ${error ? 'border-alert' : 'border-ink'}`} {...p} />}
      {hint && !error && <p className="text-sm mt-1 opacity-80">{hint}</p>}
      {error && <p id={`${id}-e`} role="alert" className="text-sm mt-1 font-semibold text-alert">{error}</p>}
    </div>
  )
}

const N = { info: 'bg-forest-tint border-forest', warn: 'bg-amber-tint border-amber-text', error: 'bg-alert-tint border-alert', ok: 'bg-forest-tint border-forest' }
export function Notice({ kind = 'info', children, className = '' }) {
  if (!children) return null
  return <div role={kind === 'error' ? 'alert' : 'status'} className={`rounded-dev border-2 px-4 py-3 font-medium ${N[kind]} ${className}`}>{children}</div>
}

export function Spinner({ label }) {
  const { t } = useTranslation()
  return <div role="status" className="flex items-center gap-2 py-6"><Loader2 className="h-6 w-6 animate-spin" aria-hidden /><span>{label || t('common.loading')}</span></div>
}

export function Empty({ children }) { return <p className="py-6 opacity-80">{children}</p> }

// Standard loading / error / unavailable wrapper for a useLoad() result.
export function Async({ q, empty, children }) {
  const { t } = useTranslation()
  if (q.loading && !q.data) return <Spinner />
  if (q.unavailable) return <Notice kind="warn">{t('err.unavailable')}</Notice>
  if (q.error) return (<div className="space-y-3"><Notice kind="error">{q.error}</Notice><Button variant="ghost" size="sm" onClick={q.reload}>{t('common.retry')}</Button></div>)
  return children
}

export function Select({ id, label, value, onChange, options }) {
  return (
    <Field id={id} label={label}>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="w-full min-h-[52px] rounded-dev border-2 border-ink bg-white px-3">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Field>
  )
}

export function Range({ id, label, value, min, max, step, onChange, fmt = (v) => v }) {
  return (
    <div>
      <label htmlFor={id} className="flex justify-between font-semibold"><span>{label}</span><span className="latin">{fmt(value)}</span></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full h-10 accent-forest" />
    </div>
  )
}

export function Toggle({ id, label, checked, onChange }) {
  return (
    <label htmlFor={id} className="flex items-center justify-between gap-4 min-h-[52px] font-semibold cursor-pointer">
      <span>{label}</span>
      <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-7 w-12 accent-forest" />
    </label>
  )
}
