import client from './client'
import { normMessage, normAlert, normActivity, normPatient, normPhrase, withId, mapList } from './normalize'
const d = (r) => r.data

// All backend integration lives here (see README for the contract).
export const api = {
  register: (b) => client.post('/auth/register', b).then(d),
  login: ({ email, password }) => {
    if (import.meta.env.VITE_AUTH_LOGIN_MODE === 'form') {
      return client.post('/auth/login', new URLSearchParams({ username: email, password }), { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }).then(d)
    }
    return client.post('/auth/login', { email, password }).then(d)
  },
  me: () => client.get('/auth/me').then(d).then(withId),
  forgot: (email) => client.post('/auth/forgot-password', { email }).then(d),
  reset: (token, new_password) => client.post('/auth/reset-password', { token, new_password }).then(d),

  patientMe: () => client.get('/patients/me').then(d).then(normPatient),
  updatePatient: (id, b) => client.patch(`/patients/${id}`, b).then(d).then(normPatient),
  getSettings: (id) => client.get(`/patients/${id}/settings`).then(d),
  updateSettings: (id, b) => client.patch(`/patients/${id}/settings`, b).then(d),

  caregiverMe: () => client.get('/caregivers/me').then(d).then(withId),
  connectPatient: (connection_code) => client.post('/caregivers/connect-patient', { connection_code }).then(d),
  caregiverPatients: () => client.get('/caregivers/patients').then(d).then((x) => mapList(x, normPatient)),

  sendMessage: (b) => client.post('/messages', b).then(d).then(normMessage),
  messages: (params) => client.get('/messages', { params }).then(d).then((x) => mapList(x, normMessage)),

  suggest: (b, signal) => client.post('/predictions/suggest', b, { signal }).then(d),

  phrases: (params) => client.get('/phrases', { params }).then(d).then((x) => mapList(x, (p) => normPhrase(p, params?.language))),
  addPhrase: (b) => client.post('/phrases', b).then(d),
  usePhrase: (id) => client.post(`/phrases/${id}/use`).then(d),

  saveCalibration: (b) => client.post('/calibration', b).then(d),
  updateCalibration: (id, b) => client.patch(`/calibration/${id}`, b).then(d),
  calibration: () => client.get('/calibration').then(d),

  sendEmotion: (b) => client.post('/emotions', b).then(d),

  sendAlert: (b) => client.post('/alerts', b).then(d).then(normAlert),
  alerts: (params) => client.get('/alerts', { params }).then(d).then((x) => mapList(x, normAlert)),
  acknowledge: (id) => client.patch(`/alerts/${id}/acknowledge`).then(d).then(normAlert),

  activity: (params) => client.get('/activity', { params }).then(d).then((x) => mapList(x, normActivity)),

  usageSummary: (params) => client.get('/usage/summary', { params }).then(d),
  usageTimeline: (params) => client.get('/usage/timeline', { params }).then(d)
}
