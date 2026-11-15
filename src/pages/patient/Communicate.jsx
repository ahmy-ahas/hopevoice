import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSettings } from '../../store/settings'
import { useSpeech } from '../../hooks/useSpeech'
import { useTracker } from '../../components/camera/TrackerProvider'
import VirtualKeyboard from '../../components/keyboard/VirtualKeyboard'
import Suggestions from '../../components/patient/Suggestions'
import { useSendMessage } from '../../components/patient/useSendMessage'
import LangSwitch from '../../components/common/LangSwitch'
import { Notice } from '../../components/common/ui'

export default function Communicate() {
  const { t } = useTranslation()
  const language = useSettings((s) => s.language)
  const [text, setText] = useState('')
  const { speak, cancel, speaking, error: speechErr } = useSpeech()
  const msg = useSendMessage(language)
  const tr = useTracker()
  const mode = useSettings((s) => s.selectionMode)
  const viaPrediction = useRef(false)
  const edit = (fn) => { msg.reset(); setText(fn) }

  const pick = (s) => { viaPrediction.current = true; edit((cur) => {
    const c = cur.trimEnd()
    return c && s.toLowerCase().startsWith(c.toLowerCase()) ? s + ' ' : (c ? c + ' ' : '') + s + ' '
  }) }
  const send = async () => { if (await msg.send(text.trim(), viaPrediction.current ? 'prediction' : 'keyboard')) { setText(''); viaPrediction.current = false } }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-navy tracking-tight">{t('nav.communicate')}</h1>
        <div className="flex items-center gap-3">
          {tr.running && <span className="text-xs sm:text-sm font-bold px-3 py-1.5 rounded-dev border border-line bg-paper-deep text-navy" role="status">{t(`mode.${mode}`)}</span>}
          <LangSwitch gaze />
        </div>
      </div>

      <div className="min-h-[140px] rounded-dev border-4 border-ink bg-white p-4 text-4xl sm:text-5xl font-bold break-words shadow-dev" aria-live="polite" aria-label={t('kb.message')} lang={language} dir={language === 'ur' ? 'rtl' : 'ltr'}>
        {text || <span className="opacity-35 text-3xl font-normal">{t('kb.placeholder')}</span>}<span className="inline-block w-1.5 h-[0.9em] bg-amber align-middle ms-1 animate-pulse" aria-hidden />
      </div>

      {msg.ok && <Notice kind="ok">{t('kb.sent')}</Notice>}
      {msg.error && <Notice kind="error">{t('kb.sendFailed')} {msg.error}</Notice>}
      {speechErr && <Notice kind="warn">{t(speechErr)}</Notice>}
      {speaking && <Notice>{t('speech.speaking')}</Notice>}

      <Suggestions text={text} language={language} onPick={pick} />

      <VirtualKeyboard language={language} speaking={speaking} canSpeak={!!text.trim()} canSend={!!text.trim() && !msg.sending}
        onChar={(c) => edit((s) => s + c)} onSpace={() => edit((s) => (s && !s.endsWith(' ') ? s + ' ' : s))}
        onBackspace={() => edit((s) => s.slice(0, -1))} onClear={() => { viaPrediction.current = false; edit(() => '') }}
        onSpeak={() => speak(text, language)} onStop={cancel} onSend={send} />
    </div>
  )
}
