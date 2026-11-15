import { useCallback, useEffect, useRef, useState } from 'react'
import { useSettings } from '../store/settings'

// Web Speech API wrapper. Reports honestly when a voice for the language is missing.
export function useSpeech() {
  const [speaking, setSpeaking] = useState(false)
  const [error, setError] = useState('')
  const voices = useRef([])
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window

  useEffect(() => {
    if (!supported) return
    const load = () => { voices.current = window.speechSynthesis.getVoices() }
    load(); window.speechSynthesis.addEventListener('voiceschanged', load)
    return () => { window.speechSynthesis.removeEventListener('voiceschanged', load); window.speechSynthesis.cancel() }
  }, [supported])

  const speak = useCallback((text, lang = 'en') => {
    setError('')
    if (!supported) { setError('speech.unsupported'); return false }
    if (!text?.trim()) return false
    const tag = lang === 'ur' ? 'ur' : 'en'
    const voice = voices.current.find((v) => v.lang.toLowerCase().startsWith(tag))
    if (tag === 'ur' && !voice) { setError('speech.noUrduVoice'); return false }
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = voice?.lang || (tag === 'ur' ? 'ur-PK' : 'en-US'); if (voice) u.voice = voice
    u.rate = useSettings.getState().ttsRate
    u.onstart = () => setSpeaking(true)
    u.onend = () => setSpeaking(false)
    u.onerror = () => { setSpeaking(false); setError('speech.failed') }
    window.speechSynthesis.speak(u)
    return true
  }, [supported])

  const cancel = useCallback(() => { if (supported) window.speechSynthesis.cancel(); setSpeaking(false) }, [supported])
  return { speak, cancel, speaking, error, supported }
}
