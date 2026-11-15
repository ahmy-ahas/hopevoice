import axios from 'axios'
import i18n from '../../translations'

export const TOKEN_KEY = 'hv-token'
const client = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1', timeout: 15000 })

client.interceptors.request.use((cfg) => {
  const t = localStorage.getItem(TOKEN_KEY)
  if (t) cfg.headers.Authorization = `Bearer ${t}`
  return cfg
})

let onExpired = null
export const setExpiredHandler = (fn) => { onExpired = fn }

client.interceptors.response.use(
  (r) => r,
  (err) => {
    const url = err.config?.url || ''
    if (err.response?.status === 401 && !url.includes('/auth/login') && localStorage.getItem(TOKEN_KEY)) onExpired?.()
    return Promise.reject(err)
  }
)

// Turns any axios/FastAPI error into a readable, translated message.
export function errorMessage(err) {
  const t = i18n.t.bind(i18n)
  if (err?.response) {
    const d = err.response.data?.detail
    if (typeof d === 'string') return d
    if (Array.isArray(d)) return d.map((x) => `${(x.loc || []).slice(1).join('.')}: ${x.msg}`).join('; ')
    if (err.response.status === 404) return t('err.notFound')
    if (err.response.status === 429) return t('err.tooMany')
    if (err.response.status >= 500) return t('err.server')
    return t('err.generic')
  }
  if (err?.code === 'ECONNABORTED') return t('err.timeout')
  return t('err.network')
}

export const isUnavailable = (err) => [404, 405, 501].includes(err?.response?.status)
export default client
