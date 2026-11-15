import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSettings } from '../../store/settings'
import { useSpeech } from '../../hooks/useSpeech'
import { useLoad } from '../../hooks/useLoad'
import { api } from '../../services/api'
import { errorMessage } from '../../services/api/client'
import { catKey } from '../../services/api/normalize'
import PhraseGrid from '../../components/patient/PhraseGrid'
import { useSendMessage } from '../../components/patient/useSendMessage'
import { Async, Button, Field, Notice, Select } from '../../components/common/ui'
import LangSwitch from '../../components/common/LangSwitch'

const DEFAULT_CATS = ['Basic needs', 'Medical needs', 'Emergency', 'General communication']

export default function Phrases() {
  const { t } = useTranslation()
  const language = useSettings((s) => s.language)
  const q = useLoad(() => api.phrases({ language }), [language])
  const { speak, cancel, speaking, error: speechErr } = useSpeech()
  const msg = useSendMessage(language)
  const [form, setForm] = useState({ text_en: '', text_ur: '', category: '' })
  const [st, setSt] = useState({ busy: false, error: '', ok: false })
  const cats = [...new Set((q.data || []).map((p) => p.category).filter(Boolean))]
  const catOpts = (cats.length ? cats : DEFAULT_CATS).map((c) => ({ value: c, label: t(`cat.${catKey(c)}`, { defaultValue: c }) }))
  const category = form.category || catOpts[0].value

  // Selecting a phrase speaks it, records its use, and sends it to the caregiver (source: phrase).
  const use = (p) => {
    speak(p.text, p.textLang)
    api.usePhrase(p.id).then(() => q.reload()).catch(() => {})
    msg.send(p.text, 'phrase', p.textLang)
  }
  const add = async (e) => {
    e.preventDefault()
    if (!form.text_en.trim() && !form.text_ur.trim()) return setSt({ busy: false, error: t('phr.needOne'), ok: false })
    setSt({ busy: true, error: '', ok: false })
    try {
      const body = { category }
      if (form.text_en.trim()) body.text_en = form.text_en.trim()
      if (form.text_ur.trim()) body.text_ur = form.text_ur.trim()
      await api.addPhrase(body)
      setForm({ text_en: '', text_ur: '', category: form.category }); setSt({ busy: false, error: '', ok: true }); q.reload()
    } catch (err) { setSt({ busy: false, error: errorMessage(err), ok: false }) }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-navy tracking-tight">{t('nav.phrases')}</h1>
        <LangSwitch gaze />
      </div>
      {speaking && <Notice>{t('speech.speaking')} <button onClick={cancel} data-gaze className="underline font-bold ms-2">{t('kb.stop')}</button></Notice>}
      {speechErr && <Notice kind="warn">{t(speechErr)}</Notice>}
      {msg.ok && <Notice kind="ok">{t('kb.sent')}</Notice>}
      {msg.error && <Notice kind="error">{t('kb.sendFailed')} {msg.error}</Notice>}
      <Async q={q}>{!q.data?.length ? <p className="opacity-80">{t('phr.empty')}</p> : <PhraseGrid phrases={q.data} onUse={use} />}</Async>

      <form onSubmit={add} className="border-t-2 border-ink pt-6 space-y-4 max-w-xl bg-white p-6 rounded-dev shadow-dev-sm" noValidate>
        <h2 className="text-xl font-extrabold text-navy">{t('phr.add')}</h2>
        <Field id="ph-en" label={t('phr.textEn')} value={form.text_en} onChange={(e) => setForm({ ...form, text_en: e.target.value })} lang="en" dir="ltr" />
        <Field id="ph-ur" label={t('phr.textUr')} value={form.text_ur} onChange={(e) => setForm({ ...form, text_ur: e.target.value })} lang="ur" dir="rtl" />
        <Select id="ph-cat" label={t('phr.category')} value={category} onChange={(v) => setForm({ ...form, category: v })} options={catOpts} />
        {st.error && <Notice kind="error">{st.error}</Notice>}{st.ok && <Notice kind="ok">{t('phr.added')}</Notice>}
        <Button type="submit" loading={st.busy}>{t('phr.addBtn')}</Button>
      </form>
    </div>
  )
}
