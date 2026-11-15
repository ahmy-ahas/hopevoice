import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './store/auth'
import ProtectedRoute from './components/common/ProtectedRoute'
import PatientLayout from './layouts/PatientLayout'
import CaregiverLayout from './layouts/CaregiverLayout'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import Forgot from './pages/auth/Forgot'
import Reset from './pages/auth/Reset'
import Home from './pages/patient/Home'
import Communicate from './pages/patient/Communicate'
import Phrases from './pages/patient/Phrases'
import Calibration from './pages/patient/Calibration'
import Settings from './pages/patient/Settings'
import Usage from './pages/shared/Usage'
import Guidelines from './pages/shared/Guidelines'
import Dashboard from './pages/caregiver/Dashboard'
import Messages from './pages/caregiver/Messages'
import Alerts from './pages/caregiver/Alerts'
import Activity from './pages/caregiver/Activity'
import Patients from './pages/caregiver/Patients'
import Profile from './pages/caregiver/Profile'
import Landing from './pages/Landing'
import { Spinner } from './components/common/ui'

function Root() {
  const { user, ready, token } = useAuth()
  if (!ready) return <div className="p-8"><Spinner /></div>
  if (token && user) return <Navigate to={`/${user.role}`} replace />
  return <Landing />
}

export default function App() {
  const loadSession = useAuth((s) => s.loadSession)
  useEffect(() => { loadSession() }, [loadSession])
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Root />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<Forgot />} />
        <Route path="/reset-password" element={<Reset />} />
        <Route path="/patient" element={<ProtectedRoute role="patient"><PatientLayout /></ProtectedRoute>}>
          <Route index element={<Home />} />
          <Route path="communicate" element={<Communicate />} />
          <Route path="phrases" element={<Phrases />} />
          <Route path="calibration" element={<Calibration />} />
          <Route path="settings" element={<Settings />} />
          <Route path="usage" element={<Usage />} />
          <Route path="guidelines" element={<Guidelines />} />
        </Route>
        <Route path="/caregiver" element={<ProtectedRoute role="caregiver"><CaregiverLayout /></ProtectedRoute>}>
          <Route index element={<Dashboard />} />
          <Route path="messages" element={<Messages />} />
          <Route path="alerts" element={<Alerts />} />
          <Route path="activity" element={<Activity />} />
          <Route path="patients" element={<Patients />} />
          <Route path="profile" element={<Profile />} />
          <Route path="usage" element={<Usage />} />
          <Route path="guidelines" element={<Guidelines />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
