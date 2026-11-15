import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../../services/api'
import { errorMessage, isUnavailable } from '../../services/api/client'
import { Notice } from '../common/ui'
import { useAuth } from '../../store/auth'

const txt = (s) => (typeof s === 'string' ? s : s?.text || s?.sentence || '')

// Requests predictions from the FastAPI backend; never fabricates suggestions locally.
export default function Suggestions({ text, language, onPick }) {
  const { t } = useTranslation()
  const patientId = useAuth((s) => s.profile?.id)
  const [st, setSt] = useState({ loading: false, items: [], error: '', unavailable: false })

  useEffect(() => {
    const ctl = new AbortController()
    const h = setTimeout(async () => {
      setSt((s) => ({ ...s, loading: true, error: '' }))
      try {
        const r = await api.suggest({ patient_id: patientId, input_text: text, language }, ctl.signal)
        const items = (Array.isArray(r) ? r : r.suggestions || []).map(txt).filter(Boolean)
        setSt({ loading: false, items, error: '', unavailable: false })
      } catch (e) {
        if (ctl.signal.aborted || e.code === 'ERR_CANCELED') return
        setSt({ loading: false, items: [], error: errorMessage(e), unavailable: isUnavailable(e) })
      }
    }, 400)
    return () => { clearTimeout(h); ctl.abort() }
  }, [text, language, patientId])

  return (
    <section aria-label={t('sug.title')} aria-busy={st.loading}>
      <h2 className="font-bold mb-2">{t('sug.title')}</h2>
      {st.unavailable ? <Notice kind="warn">{t('err.unavailable')}</Notice>
        : st.error ? <Notice kind="error">{t('sug.error')} {st.error}</Notice>
        : st.loading && !st.items.length ? <p>{t('common.loading')}</p>
        : !st.items.length ? <p className="opacity-80">{t('sug.empty')}</p>
        : (
          <div className="grid sm:grid-cols-2 gap-2">
            {st.items.map((s) => (
              <button key={s} data-gaze onClick={() => onPick(s)} lang={language}
                className="min-h-[64px] text-start rounded-dev border-2 border-forest bg-forest-tint px-4 text-lg font-semibold hover:bg-white">{s}</button>
            ))}
          </div>
        )}
    </section>
  )
}
