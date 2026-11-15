// The only place that knows the backend's settings field names. Edit here if your schema differs.
export function fromServer(r) {
  const s = r?.settings ?? r ?? {}
  const out = {}
  const pick = (k, ...names) => { for (const n of names) if (s[n] !== undefined && s[n] !== null) { out[k] = s[n]; return } }
  pick('language', 'language', 'preferred_language')
  pick('sensitivity', 'sensitivity', 'eye_sensitivity')
  pick('blinkMs', 'blink_ms', 'blink_confirmation_ms')
  pick('selectionMode', 'selection_mode')
  pick('ttsRate', 'tts_rate')
  pick('emotionEnabled', 'emotion_detection_enabled', 'emotion_enabled')
  pick('highContrast', 'high_contrast')
  pick('largeText', 'large_text')
  pick('cameraId', 'camera_id')
  pick('showPreview', 'show_preview')
  if (s.dwell_time !== undefined && s.dwell_time !== null) out.dwellMs = s.dwell_time <= 20 ? Math.round(s.dwell_time * 1000) : s.dwell_time // seconds (or ms)
  else if (s.dwell_ms != null) out.dwellMs = s.dwell_ms
  return out
}

export function toServer(p) {
  const m = { language: 'language', sensitivity: 'sensitivity', blinkMs: 'blink_ms', selectionMode: 'selection_mode', ttsRate: 'tts_rate', emotionEnabled: 'emotion_detection_enabled', highContrast: 'high_contrast', largeText: 'large_text', cameraId: 'camera_id', showPreview: 'show_preview' }
  const out = {}
  for (const [k, v] of Object.entries(p)) {
    if (k === 'dwellMs') out.dwell_time = v / 1000 // seconds
    else if (m[k]) out[m[k]] = v
  }
  return out
}
