import { useTranslation } from 'react-i18next'
import { useTracker } from './TrackerProvider'

export default function GazeChip({ className = '' }) {
  const { t } = useTranslation()
  const tracker = useTracker() || {}
  const { running, faceFound } = tracker

  let dotColor = 'bg-ink/40'
  let label = t('home.eyeOff')

  if (running) {
    if (faceFound) {
      dotColor = 'bg-forest'
      label = t('home.eyeOn')
    } else {
      dotColor = 'bg-amber'
      label = t('camera.status.noFace')
    }
  }

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border-2 border-ink bg-white text-xs font-bold shadow-dev-sm select-none ${className}`} role="status">
      <span className={`w-2.5 h-2.5 rounded-full ${dotColor} shrink-0 animate-pulse`} aria-hidden="true" />
      <span className="text-navy truncate">
        {running && faceFound ? `Gaze: ${label}` : label}
      </span>
    </div>
  )
}
