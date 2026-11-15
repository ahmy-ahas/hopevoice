import { useEffect, useRef, useState } from 'react'
import { socket } from '../services/websocket/socket'

export function useLiveEvents(handler) {
  const ref = useRef(handler)
  ref.current = handler
  useEffect(() => socket.subscribe((e) => ref.current(e)), [])
}
export function useSocketStatus() {
  const [s, setS] = useState('closed')
  useEffect(() => socket.onStatus(setS), [])
  return s
}
