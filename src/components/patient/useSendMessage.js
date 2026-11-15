import { useState } from 'react'
import { api } from '../../services/api'
import { errorMessage } from '../../services/api/client'
import { useAuth } from '../../store/auth'

// source: 'keyboard' | 'prediction' | 'phrase'
export function useSendMessage(language) {
  const patientId = useAuth((s) => s.profile?.id)
  const [state, setState] = useState({ sending: false, ok: false, error: '' })
  const send = async (text, source = 'keyboard', lang = language) => {
    setState({ sending: true, ok: false, error: '' })
    try { await api.sendMessage({ patient_id: patientId, message_text: text, language: lang, source }); setState({ sending: false, ok: true, error: '' }); return true }
    catch (e) { setState({ sending: false, ok: false, error: errorMessage(e) }); return false }
  }
  return { ...state, send, reset: () => setState({ sending: false, ok: false, error: '' }) }
}
