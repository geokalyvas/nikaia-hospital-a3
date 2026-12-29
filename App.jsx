import { Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import AuthPage from './pages/AuthPage';
import InfoPortalPage from './pages/InfoPortalPage';
import DoctorsSearchPage from './pages/DoctorsSearchPage';
import PatientDashboard from './pages/PatientDashboard';
import DoctorDashboard from './pages/DoctorDashboard';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/info" element={<InfoPortalPage />} />
      <Route path="/doctors" element={<DoctorsSearchPage />} />
      <Route path="/patient" element={<PatientDashboard />} />
      <Route path="/doctor" element={<DoctorDashboard />} />
    </Routes>
  );
}