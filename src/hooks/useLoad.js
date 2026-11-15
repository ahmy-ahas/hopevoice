import { useCallback, useEffect, useState } from 'react'
import { errorMessage, isUnavailable } from '../services/api/client'

// Generic loader: { data, loading, error, unavailable, reload, setData }
export function useLoad(fn, deps = []) {
  const [state, set] = useState({ data: null, loading: true, error: '', unavailable: false })
  const run = useCallback(async () => {
    set((s) => ({ ...s, loading: true, error: '' }))
    try { set({ data: await fn(), loading: false, error: '', unavailable: false }) }
    catch (e) { set({ data: null, loading: false, error: errorMessage(e), unavailable: isUnavailable(e) }) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => { run() }, [run])
  return { ...state, reload: run, setData: (d) => set((s) => ({ ...s, data: typeof d === 'function' ? d(s.data) : d })) }
}
