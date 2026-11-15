import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en'
import ur from './ur'

let lang = 'en'
try { lang = JSON.parse(localStorage.getItem('hv-settings'))?.language || 'en' } catch { /* default */ }

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ur: { translation: ur } },
  lng: lang, fallbackLng: 'en', keySeparator: false, interpolation: { escapeValue: false }
})
export default i18n
