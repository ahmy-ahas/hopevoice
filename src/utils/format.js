export const fmtTime = (iso, lang = 'en') => {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d)) return String(iso)
  return d.toLocaleString(lang === 'ur' ? 'ur-PK' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })
}
export const toList = (d) => (Array.isArray(d) ? d : d?.items || d?.results || d?.data || [])
export const toSnake = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase()), v]))
export const toCamel = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v]))
export const sameDay = (iso, ymd) => !ymd || (iso && new Date(iso).toLocaleDateString('en-CA') === ymd)
