import { useSettings } from '../../store/settings'

export default function LangSwitch({ gaze }) {
  const lang = useSettings((s) => s.language), set = useSettings((s) => s.setLanguage)
  return (
    <div role="group" aria-label="Language / زبان" className="inline-flex rounded-dev border-2 border-ink overflow-hidden">
      {[['en', 'English'], ['ur', 'اردو']].map(([k, l]) => (
        <button key={k} {...(gaze ? { 'data-gaze': true } : {})} onClick={() => set(k)} aria-pressed={lang === k} lang={k}
          className={`min-h-[44px] px-4 font-bold ${lang === k ? 'bg-forest text-paper' : 'bg-paper'}`}>{l}</button>
      ))}
    </div>
  )
}
