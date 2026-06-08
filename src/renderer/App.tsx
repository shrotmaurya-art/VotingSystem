import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import ErrorBoundary from './components/ErrorBoundary';
import AdminLogin from './pages/AdminLogin';
import AdminLayout from './components/admin/AdminLayout';
import AdminOverview from './pages/admin/AdminOverview';
import HouseList from './pages/admin/HouseList';
import CandidateList from './pages/admin/CandidateList';
import ElectionControl from './pages/admin/ElectionControl';
import ResultsDashboard from './pages/admin/ResultsDashboard';
import VotingScreen from './pages/voter/VotingScreen';
import SplashScreen from './components/SplashScreen';
import { useState } from 'react';

// No placeholders currently needed

function App() {
  const [showSplash, setShowSplash] = useState(true);

  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  return (
    <ErrorBoundary>
    <HashRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            fontFamily: 'Noto Sans, sans-serif',
            fontSize: '13px',
            borderRadius: '0px',
            border: '1px solid #D4C9B0',
          },
        }}
      />
      <Routes>
        <Route path="/admin/login" element={<AdminLogin />} />
        
        {/* Admin Routes wrapped in Layout */}
        <Route element={<AdminLayout />}>
          <Route path="/admin/dashboard" element={<AdminOverview />} />
          <Route path="/admin/houses" element={<HouseList />} />
          <Route path="/admin/candidates" element={<CandidateList />} />
          <Route path="/admin/control" element={<ElectionControl />} />
          <Route path="/admin/results" element={<ResultsDashboard />} />
        </Route>

        <Route path="/voter" element={<VotingScreen />} />
        <Route path="*" element={<Navigate to="/admin/login" replace />} />
      </Routes>
    </HashRouter>
    </ErrorBoundary>
  );
}

export default App;
