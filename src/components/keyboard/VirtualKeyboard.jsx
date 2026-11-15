import { useTranslation } from 'react-i18next'
import { Delete, Trash2, Volume2, Send, Square } from 'lucide-react'
import { Button } from '../common/ui'

const QWERTY_ROWS = [
  'QWERTYUIOP'.split(''),
  'ASDFGHJKL'.split(''),
  'ZXCVBNM'.split('')
]
const UR = 'ا ب پ ت ٹ ث ج چ ح خ د ڈ ذ ر ڑ ز ژ س ش ص ض ط ظ ع غ ف ق ک گ ل م ن و ہ ھ ء ی ے'.split(' ')

// Large keys, all selectable by mouse, touch, keyboard or eye control (data-gaze).
export default function VirtualKeyboard({ language, onChar, onSpace, onBackspace, onClear, onSpeak, onStop, onSend, speaking, canSend, canSpeak }) {
  const { t } = useTranslation()
  const isUrdu = language === 'ur'

  return (
    <div className="space-y-3" role="group" aria-label={t('kb.label')}>
      {/* Letter Keys Grid */}
      {isUrdu ? (
        <div className="grid grid-cols-7 sm:grid-cols-10 gap-2" dir="rtl">
          {UR.map((c) => (
            <button key={c} data-gaze onClick={() => onChar(c)} lang={language}
              className="min-h-[68px] rounded-dev border-2 border-ink bg-white text-3xl font-bold keycap hover:bg-navy-tint transition-all">{c}</button>
          ))}
        </div>
      ) : (
        <div className="space-y-2" dir="ltr">
          <div className="grid grid-cols-10 gap-1.5 sm:gap-2">
            {QWERTY_ROWS[0].map((c) => (
              <button key={c} data-gaze onClick={() => onChar(c)} lang={language}
                className="min-h-[68px] rounded-dev border-2 border-ink bg-white text-2xl sm:text-3xl font-bold keycap hover:bg-navy-tint transition-all">{c}</button>
            ))}
          </div>
          <div className="grid grid-cols-9 gap-1.5 sm:gap-2 max-w-[92%] mx-auto">
            {QWERTY_ROWS[1].map((c) => (
              <button key={c} data-gaze onClick={() => onChar(c)} lang={language}
                className="min-h-[68px] rounded-dev border-2 border-ink bg-white text-2xl sm:text-3xl font-bold keycap hover:bg-navy-tint transition-all">{c}</button>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2 max-w-[72%] mx-auto">
            {QWERTY_ROWS[2].map((c) => (
              <button key={c} data-gaze onClick={() => onChar(c)} lang={language}
                className="min-h-[68px] rounded-dev border-2 border-ink bg-white text-2xl sm:text-3xl font-bold keycap hover:bg-navy-tint transition-all">{c}</button>
            ))}
          </div>
        </div>
      )}

      {/* Function Keys Group */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
        <Button size="lg" gaze onClick={onSpace} className="col-span-2 !bg-[#425066] !text-paper !border-ink hover:!bg-[#323D4E] shadow-dev">
          {t('kb.space')}
        </Button>
        <Button size="lg" gaze onClick={onBackspace} className="!bg-[#425066] !text-paper !border-ink hover:!bg-[#323D4E] shadow-dev">
          <Delete className="h-6 w-6 rtl:-scale-x-100" aria-hidden />
          {t('kb.backspace')}
        </Button>
        <Button size="lg" gaze onClick={onClear} className="!bg-[#425066] !text-paper !border-ink hover:!bg-[#323D4E] shadow-dev">
          <Trash2 className="h-6 w-6" aria-hidden />
          {t('kb.clear')}
        </Button>
        {speaking ? (
          <Button size="lg" gaze onClick={onStop} className="!bg-amber !text-navy-dark !border-ink hover:brightness-95 shadow-dev font-extrabold">
            <Square className="h-6 w-6" aria-hidden />
            {t('kb.stop')}
          </Button>
        ) : (
          <Button size="lg" gaze disabled={!canSpeak} onClick={onSpeak} className="!bg-navy !text-paper !border-navy hover:!bg-navy-dark shadow-dev">
            <Volume2 className="h-6 w-6" aria-hidden />
            {t('kb.speak')}
          </Button>
        )}
        <Button size="lg" gaze disabled={!canSend} onClick={onSend} className="col-span-1 sm:col-span-3 !bg-navy-dark !text-paper !border-ink hover:!bg-black shadow-dev">
          <Send className="h-6 w-6 rtl:-scale-x-100" aria-hidden />
          {t('kb.send')}
        </Button>
      </div>
    </div>
  )
}
