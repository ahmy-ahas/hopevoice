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
    <Link to={`/${role}/usage`} data-gaze className="inline-flex items-center min-h-[52px] px-5 rounded-dev bg-forest text-paper border-2 border-forest font-bold hover:bg-forest-dark">
      {t('guide.continue')}
    </Link>
  )
  return (
    <div className="space-y-8 max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold">{t('guide.title')}</h1>
          <p className="mt-1 max-w-prose">{t(`guide.intro.${role}`)}</p>
        </div>
        {go}
      </div>

      <ol className="space-y-8">
        {GUIDE[role].map(([key, n], i) => (
          <li key={key} className="grid grid-cols-[auto_1fr] gap-x-4 border-t-4 border-ink pt-3">
            <span className="text-3xl font-extrabold text-forest latin leading-none" aria-hidden>{i + 1}</span>
            <section aria-labelledby={`g-${key}`}>
              <h2 id={`g-${key}`} className="text-xl font-extrabold">{t(`guide.${role}.${key}.title`)}</h2>
              <ul className="mt-2 space-y-2 list-disc ps-5 text-lg">
                {Array.from({ length: n }, (_, j) => <li key={j}>{t(`guide.${role}.${key}.${j + 1}`)}</li>)}
              </ul>
            </section>
          </li>
        ))}
      </ol>

      <div className="border-t-4 border-ink pt-4 flex flex-wrap items-center justify-between gap-4">
        <p className="font-semibold">{t('guide.again')}</p>
        {go}
      </div>
    </div>
  )
}
