import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useCare } from '../../store/care'
import { api } from '../../services/api'
import { errorMessage } from '../../services/api/client'
import { Button, Field, Notice, Spinner } from '../../components/common/ui'

export default function Patients() {
  const { t } = useTranslation()
  const { patients, selectedId, select, load, loading, online } = useCare()
  const [code, setCode] = useState(''), [st, setSt] = useState({ busy: false, error: '', ok: false })
  const connect = async (e) => {
    e.preventDefault()
    if (!code.trim()) return setSt({ busy: false, error: t('val.required'), ok: false })
    setSt({ busy: true, error: '', ok: false })
    try { await api.connectPatient(code.trim()); setCode(''); await load(); setSt({ busy: false, error: '', ok: true }) }
    catch (err) { setSt({ busy: false, error: errorMessage(err), ok: false }) }
  }
  return (
    <div className="space-y-8 max-w-2xl">
      <div className="bg-white p-6 sm:p-8 rounded-dev border-2 border-ink shadow-dev space-y-6">
        <h1 className="text-3xl font-extrabold text-navy tracking-tight">{t('cg.patients')}</h1>
        {loading && !patients.length ? <Spinner /> : !patients.length ? <p className="opacity-80 font-medium">{t('cg.noPatient')}</p> : (
          <ul className="divide-y-2 divide-line border-y-2 border-line">
            {patients.map((p) => (
              <li key={p.id} className="py-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-extrabold text-lg text-navy">{p.full_name}</p>
                  <p className="text-xs font-semibold opacity-75 mt-0.5">{online[p.id] === undefined ? t('cg.statusUnknown') : online[p.id] ? t('cg.online') : t('cg.offline')}</p>
                </div>
                <Button size="sm" variant={String(p.id) === String(selectedId) ? 'primary' : 'ghost'} onClick={() => select(p.id)} aria-pressed={String(p.id) === String(selectedId)}>
                  {String(p.id) === String(selectedId) ? t('cg.selected') : t('cg.select')}
                </Button>
              </li>))}
          </ul>)}
      </div>

      <div className="bg-white p-6 sm:p-8 rounded-dev border-2 border-ink shadow-dev space-y-4">
        <h2 className="text-xl font-extrabold text-navy">{t('cg.connect')}</h2>
        <form onSubmit={connect} noValidate className="space-y-4">
          <Field id="code" label={t('cg.code')} hint={t('cg.codeHelp')} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" />
          {st.error && <Notice kind="error">{st.error}</Notice>}{st.ok && <Notice kind="ok">{t('cg.connected')}</Notice>}
          <Button type="submit" loading={st.busy}>{t('cg.connectBtn')}</Button>
        </form>
      </div>
    </div>
  )
}
