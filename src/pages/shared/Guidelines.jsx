import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../store/auth'

// Number of items per section. Text lives in translations: guide.<role>.<section>.title / .1 .2 ...
const GUIDE = {
  patient: [['start', 3], ['select', 3], ['write', 4], ['phrases', 2], ['emergency', 4], ['connect', 2], ['privacy', 4]],
  caregiver: [['connect', 2], ['live', 3], ['alerts', 4], ['history', 2], ['privacy', 3]]
}

export default function Guidelines() {
  const { t } = useTranslation()
  const role = useAuth((s) => s.user?.role) || 'patient'
  const go = (
    <Link to={`/${role}/usage`} data-gaze className="inline-flex items-center min-h-[52px] px-5 rounded-dev bg-navy text-paper border-2 border-navy font-bold shadow-dev hover:bg-navy-dark active:translate-y-0.5 transition-all">
      {t('guide.continue')}
    </Link>
  )
  return (
    <div className="space-y-8 max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-navy tracking-tight">{t('guide.title')}</h1>
          <p className="mt-1 max-w-prose text-ink/80 font-medium">{t(`guide.intro.${role}`)}</p>
        </div>
        {go}
      </div>

      <ol className="space-y-6">
        {GUIDE[role].map(([key, n], i) => (
          <li key={key} className="grid grid-cols-[auto_1fr] gap-x-5 bg-white rounded-dev border-2 border-ink p-5 sm:p-6 shadow-dev-sm items-start">
            <span className="w-10 h-10 rounded-dev bg-navy text-paper flex items-center justify-center font-bold text-lg latin shrink-0 shadow-dev-sm" aria-hidden>
              {i + 1}
            </span>
            <section aria-labelledby={`g-${key}`} className="space-y-2">
              <h2 id={`g-${key}`} className="text-xl font-extrabold text-navy">{t(`guide.${role}.${key}.title`)}</h2>
              <ul className="space-y-2 list-disc ps-5 text-base sm:text-lg text-ink/85 font-medium leading-relaxed">
                {Array.from({ length: n }, (_, j) => <li key={j}>{t(`guide.${role}.${key}.${j + 1}`)}</li>)}
              </ul>
            </section>
          </li>
        ))}
      </ol>

      <div className="border-t-4 border-ink pt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="font-bold text-navy">{t('guide.again')}</p>
        {go}
      </div>
    </div>
  )
}
