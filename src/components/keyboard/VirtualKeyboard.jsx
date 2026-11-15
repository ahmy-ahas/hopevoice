import { useTranslation } from 'react-i18next'
import { Delete, Trash2, Volume2, Send, Square } from 'lucide-react'
import { Button } from '../common/ui'

const EN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
const UR = 'ا ب پ ت ٹ ث ج چ ح خ د ڈ ذ ر ڑ ز ژ س ش ص ض ط ظ ع غ ف ق ک گ ل م ن و ہ ھ ء ی ے'.split(' ')

// Large keys, all selectable by mouse, touch, keyboard or eye control (data-gaze).
export default function VirtualKeyboard({ language, onChar, onSpace, onBackspace, onClear, onSpeak, onStop, onSend, speaking, canSend, canSpeak }) {
  const { t } = useTranslation()
  const letters = language === 'ur' ? UR : EN
  const cols = language === 'ur' ? 'grid-cols-7 sm:grid-cols-10' : 'grid-cols-7 sm:grid-cols-9'
  return (
    <div className="space-y-3" role="group" aria-label={t('kb.label')}>
      <div className={`grid ${cols} gap-2`} dir={language === 'ur' ? 'rtl' : 'ltr'}>
        {letters.map((c) => (
          <button key={c} data-gaze onClick={() => onChar(c)} lang={language}
            className="min-h-[68px] rounded-dev border-2 border-ink bg-white text-3xl font-bold hover:bg-forest-tint">{c}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Button variant="ghost" size="lg" gaze onClick={onSpace} className="col-span-2">{t('kb.space')}</Button>
        <Button variant="ghost" size="lg" gaze onClick={onBackspace}><Delete className="h-6 w-6" aria-hidden />{t('kb.backspace')}</Button>
        <Button variant="ghost" size="lg" gaze onClick={onClear}><Trash2 className="h-6 w-6" aria-hidden />{t('kb.clear')}</Button>
        {speaking
          ? <Button variant="accent" size="lg" gaze onClick={onStop}><Square className="h-6 w-6" aria-hidden />{t('kb.stop')}</Button>
          : <Button variant="primary" size="lg" gaze disabled={!canSpeak} onClick={onSpeak}><Volume2 className="h-6 w-6" aria-hidden />{t('kb.speak')}</Button>}
        <Button variant="primary" size="lg" gaze disabled={!canSend} onClick={onSend} className="col-span-1 sm:col-span-3"><Send className="h-6 w-6 rtl:-scale-x-100" aria-hidden />{t('kb.send')}</Button>
      </div>
    </div>
  )
}
