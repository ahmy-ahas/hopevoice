import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'
import { useSettings } from '../../store/settings'
import { eyeFeatures, applyModel, defaultModel } from '../../utils/gaze'

const WASM = import.meta.env.VITE_MP_WASM_URL || 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
const MODEL = import.meta.env.VITE_MP_MODEL_URL || 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
const Ctx = createContext(null)
export const useTracker = () => useContext(Ctx)

const avg = (bs, a, b) => ((bs[a] || 0) + (bs[b] || 0)) / 2

export function TrackerProvider({ children }) {
  const { t } = useTranslation()
  const showPreview = useSettings((s) => s.showPreview)
  const videoRef = useRef(null), cursorRef = useRef(null)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const [faceFound, setFaceFound] = useState(false)
  const [expression, setExpression] = useState('unknown')
  const [calibrated, setCalibrated] = useState(false)
  const R = useRef({ model: null, feat: null, smooth: null, target: null, dwellStart: 0, locked: null, lockUntil: 0, closedSince: 0, cand: null, candSince: 0, lastT: -1, lastFace: 0, running: false, raf: 0 }).current

  const setModel = useCallback((m) => { R.model = m; setCalibrated(!!m) }, [R])
  const getFeatures = useCallback(() => (R.feat && performance.now() - R.feat.t < 300 ? R.feat : null), [R])

  const clearTarget = useCallback(() => {
    if (R.target) delete R.target.dataset.gazed
    R.target = null; R.locked = null
  }, [R])

  const fire = useCallback((el) => {
    el.dataset.fired = '1'
    setTimeout(() => delete el.dataset.fired, 350)
    el.click()
  }, [])

  const pick = (px, py) => {
    for (const e of document.elementsFromPoint(px, py)) {
      const g = e.closest('[data-gaze]')
      if (g && !g.disabled) return g
      if (e.closest('[data-gaze-block]')) return null
    }
    return null
  }

  const stop = useCallback(() => {
    R.running = false; cancelAnimationFrame(R.raf)
    videoRef.current?.srcObject?.getTracks().forEach((tr) => tr.stop())
    if (videoRef.current) videoRef.current.srcObject = null
    if (cursorRef.current) cursorRef.current.style.display = 'none'
    clearTarget(); setFaceFound(false); setExpression('unknown'); setStatus('idle')
  }, [R, clearTarget])

  const loop = useCallback(() => {
    if (!R.running) return
    R.raf = requestAnimationFrame(loop)
    const v = videoRef.current
    if (!v || v.readyState < 2 || v.currentTime === R.lastT) return
    R.lastT = v.currentTime
    const now = performance.now(), s = useSettings.getState(), cur = cursorRef.current
    let res
    try { res = R.landmarker.detectForVideo(v, now) } catch { return }
    const lm = res.faceLandmarks?.[0]
    if (!lm) {
      if (now - R.lastFace > 700) { setFaceFound(false); setExpression('unknown'); if (cur) cur.style.display = 'none'; clearTarget() }
      return
    }
    R.lastFace = now; setFaceFound(true)
    const bs = {}
    for (const c of res.faceBlendshapes?.[0]?.categories || []) bs[c.categoryName] = c.score
    const blink = avg(bs, 'eyeBlinkLeft', 'eyeBlinkRight')
    const closed = blink > 0.55

    // Emotion: simple, stable read-out of facial movements (not a diagnosis).
    if (s.emotionEnabled) {
      const sc = { happy: avg(bs, 'mouthSmileLeft', 'mouthSmileRight'),
        sad: avg(bs, 'mouthFrownLeft', 'mouthFrownRight') * 0.6 + (bs.browInnerUp || 0) * 0.4,
        angry: avg(bs, 'browDownLeft', 'browDownRight') * 0.6 + avg(bs, 'noseSneerLeft', 'noseSneerRight') * 0.4 }
      const th = { happy: 0.5, sad: 0.45, angry: 0.5 }
      const best = Object.keys(sc).filter((k) => sc[k] > th[k]).sort((a, b) => sc[b] - sc[a])[0] || 'neutral'
      R.score = best === 'neutral' ? 0 : Math.min(1, sc[best])
      if (best !== R.cand) { R.cand = best; R.candSince = now } else if (now - R.candSince > 1200) setExpression(best)
    } else setExpression('unknown')

    // Gaze
    const f = eyeFeatures(lm)
    if (f && blink < 0.3) {
      R.feat = { ...f, t: now }
      const m = R.model || defaultModel(s.sensitivity)
      const p = applyModel(m, f)
      const x = Math.min(1, Math.max(0, p.x)), y = Math.min(1, Math.max(0, p.y))
      R.smooth = R.smooth ? { x: R.smooth.x + 0.25 * (x - R.smooth.x), y: R.smooth.y + 0.25 * (y - R.smooth.y) } : { x, y }
      const px = R.smooth.x * window.innerWidth, py = R.smooth.y * window.innerHeight
      if (cur) { cur.style.display = 'block'; cur.style.transform = `translate(${px}px,${py}px)` }
      const el = pick(px, py)
      if (el !== R.target) {
        if (R.target) delete R.target.dataset.gazed
        R.target = el; R.dwellStart = now
        if (el) el.dataset.gazed = 'true'
        if (R.locked && el !== R.locked) R.locked = null
      }
      if (s.selectionMode === 'dwell') {
        const prog = el && el !== R.locked ? (now - R.dwellStart) / s.dwellMs : 0
        cur?.style.setProperty('--p', Math.min(1, prog))
        if (prog >= 1 && now > R.lockUntil) { fire(el); R.locked = el; R.lockUntil = now + 800 }
      }
    }

    // Blink confirmation: only deliberate, long blinks select. Short involuntary blinks are ignored.
    if (closed && !R.closedSince) R.closedSince = now
    if (closed && s.selectionMode === 'blink') cur?.style.setProperty('--p', Math.min(1, (now - R.closedSince) / s.blinkMs))
    if (!closed && R.closedSince) {
      const dur = now - R.closedSince; R.closedSince = 0
      if (s.selectionMode === 'blink') {
        cur?.style.setProperty('--p', 0)
        if (dur >= s.blinkMs && dur < 3000 && R.target && now > R.lockUntil) { fire(R.target); R.lockUntil = now + 800 }
      }
    }
  }, [R, clearTarget, fire])

  const start = useCallback(async () => {
    setError(''); setStatus('requesting')
    const s = useSettings.getState()
    try {
      if (!navigator.mediaDevices?.getUserMedia) { setStatus('unsupported'); return }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { deviceId: s.cameraId ? { exact: s.cameraId } : undefined, width: 640, height: 480 } })
      videoRef.current.srcObject = stream
      await videoRef.current.play()
      setStatus('loading')
      if (!R.landmarker) {
        const fs = await FilesetResolver.forVisionTasks(WASM)
        R.landmarker = await FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: MODEL }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true })
      }
      R.running = true; setStatus('running'); loop()
    } catch (e) {
      stop()
      setStatus(e.name === 'NotAllowedError' ? 'denied' : e.name === 'NotFoundError' || e.name === 'OverconstrainedError' ? 'nocamera' : 'error')
      setError(e.message || '')
    }
  }, [R, loop, stop])

  useEffect(() => () => stop(), [stop])

  const getExprScore = useCallback(() => R.score || 0, [R])
  const value = { getExprScore, status, error, faceFound, expression, calibrated, start, stop, setModel, getFeatures, running: status === 'running' }
  return (
    <Ctx.Provider value={value}>
      {children}
      <div ref={cursorRef} className="gaze-cursor" aria-hidden="true" />
      <div className={`fixed top-2 end-2 z-40 w-32 sm:w-36 rounded-dev border-2 border-ink bg-white p-1.5 shadow-dev pointer-events-none ${status === 'idle' || !showPreview ? 'hidden' : ''}`}>
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[4px] bg-ink flex items-center justify-center">
          <video ref={videoRef} muted playsInline className="w-full h-full object-cover -scale-x-100" aria-label={t('camera.preview')} />
          {/* Static Viewfinder Oval Alignment Guide */}
          <div
            className={`absolute inset-2 rounded-full border-2 border-dashed pointer-events-none transition-colors duration-300 ${
              faceFound ? 'border-forest opacity-90' : 'border-alert/70 opacity-60'
            }`}
            aria-hidden="true"
          />
        </div>
        <p className="text-[11px] font-bold text-center px-1 pt-1.5 text-navy truncate" role="status">
          {t(`camera.status.${status === 'running' && !faceFound ? 'noFace' : status}`)}
        </p>
      </div>
    </Ctx.Provider>
  )
}
