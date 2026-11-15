import { useTranslation } from 'react-i18next'
import { catKey } from '../../services/api/normalize'

export default function PhraseGrid({ phrases, onUse }) {
  const { t } = useTranslation()
  const cats = [...new Set(phrases.map((p) => catKey(p.category)))]
  return (
    <div className="space-y-8">
      {cats.map((c) => (
        <section key={c} aria-labelledby={`c-${c}`}>
          <h2 id={`c-${c}`} className={`text-xl font-extrabold mb-3 ${c === 'emergency' ? 'text-alert' : ''}`}>{t(`cat.${c}`, { defaultValue: c })}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {phrases.filter((p) => catKey(p.category) === c).map((p) => (
              <button key={p.id} data-gaze onClick={() => onUse(p)} lang={p.textLang}
                className={`min-h-[84px] rounded-dev border-2 px-4 text-start text-xl font-bold ${c === 'emergency' ? 'border-alert bg-alert-tint' : 'border-ink bg-white'} hover:bg-forest-tint`}>
                {p.text}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
