import { useTranslation } from 'react-i18next'
import { catKey } from '../../services/api/normalize'

export default function PhraseGrid({ phrases, onUse }) {
  const { t } = useTranslation()
  const cats = [...new Set(phrases.map((p) => catKey(p.category)))]
  return (
    <div className="space-y-8">
      {cats.map((c) => (
        <section key={c} aria-labelledby={`c-${c}`}>
          <div className="flex items-center gap-2 mb-3">
            <span className={`w-1.5 h-4 rounded-sm ${c === 'emergency' ? 'bg-alert' : 'bg-navy'}`} aria-hidden />
            <h2 id={`c-${c}`} className={`text-xl font-extrabold tracking-tight ${c === 'emergency' ? 'text-alert' : 'text-navy'}`}>{t(`cat.${c}`, { defaultValue: c })}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {phrases.filter((p) => catKey(p.category) === c).map((p) => (
              <button key={p.id} data-gaze onClick={() => onUse(p)} lang={p.textLang}
                className={`min-h-[84px] rounded-dev border-2 px-4 text-start text-xl font-bold keycap transition-all ${c === 'emergency' ? 'border-alert bg-alert-tint text-alert shadow-dev-alert hover:bg-white' : 'border-ink bg-white text-ink shadow-dev hover:bg-navy-tint'}`}>
                {p.text}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
