// Maps backend documents (Mongo-style field names) to the shapes the UI uses.
const id = (x) => x?.id ?? x?._id ?? null
const list = (d) => (Array.isArray(d) ? d : d?.items || d?.results || d?.data || [])

export const normMessage = (m) => ({ ...m, id: m.id ?? m._id ?? m.message_id, content: m.message_text ?? m.content ?? '' })
export const normAlert = (a) => ({ ...a, id: a.id ?? a._id ?? a.alert_id })
export const normActivity = (a) => ({ ...a, id: id(a), type: a.activity_type ?? a.type, detail: a.description ?? a.detail })
export const normPatient = (p) => ({ ...p, id: id(p), full_name: p.full_name ?? p.name ?? p.user?.full_name ?? p.profile_information?.full_name ?? '' })
export const normPhrase = (p, lang = 'en') => {
  const wantUr = lang === 'ur'
  const text = wantUr ? p.text_ur || p.text_en : p.text_en || p.text_ur
  const textLang = wantUr ? (p.text_ur ? 'ur' : 'en') : (p.text_en ? 'en' : 'ur')
  return { ...p, id: id(p), text: text || '', textLang }
}
export const withId = (x) => (x ? { ...x, id: id(x) } : x)
export const mapList = (d, fn) => list(d).map(fn)
export { list }

// Backend category strings are free text ("Basic needs", "basic_needs", ...). Map to a stable key for labels.
export const catKey = (c = '') => {
  const s = String(c).toLowerCase()
  return s.includes('basic') ? 'basic' : s.includes('medic') ? 'medical' : s.includes('emerg') ? 'emergency' : s.includes('general') ? 'general' : s || 'general'
}
