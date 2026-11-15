import { useSettings } from '../../store/settings'

export default function LangSwitch({ gaze }) {
  const lang = useSettings((s) => s.language), set = useSettings((s) => s.setLanguage)
  return (
    <div role="group" aria-label="Language / زبان" className="inline-flex rounded-dev border-2 border-ink overflow-hidden bg-paper shadow-dev-sm">
      {[['en', 'English'], ['ur', 'اردو']].map(([k, l]) => (
        <button key={k} {...(gaze ? { 'data-gaze': true } : {})} onClick={() => set(k)} aria-pressed={lang === k} lang={k}
          className={`min-h-[44px] px-4 font-bold transition-colors ${lang === k ? 'bg-navy text-paper' : 'bg-paper text-ink hover:bg-navy-tint'}`}>{l}</button>
      ))}
    </div>
  )
}
