import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LangProvider } from './context/LangContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Login from './pages/Login';
import ProfileSetup from './pages/ProfileSetup';
import Home from './pages/Home';
import Crop from './pages/Crop';
import Pest from './pages/Pest';
import Market from './pages/Market';
import Irrigation from './pages/Irrigation';

function AppContent() {
  const { currentUser, loading } = useAuth();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-leaf font-bold">Loading...</div>;
  }

  return (
    <Router>
      <div className="min-h-screen bg-fog text-soil font-body">
        {currentUser && <Navbar />}
        <main className="max-w-[960px] mx-auto p-4 md:p-8">
          <Routes>
            <Route path="/login" element={currentUser ? <Navigate to="/" /> : <Login />} />
            
            {/* Protected Routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/profile-setup" element={<ProfileSetup />} />
              <Route path="/" element={<Home />} />
              <Route path="/crop" element={<Crop />} />
              <Route path="/pest" element={<Pest />} />
              <Route path="/market" element={<Market />} />
              <Route path="/irrigation" element={<Irrigation />} />
            </Route>

            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

function App() {
  return (
    <AuthProvider>
      <LangProvider>
        <AppContent />
      </LangProvider>
    </AuthProvider>
  );
}

export default App;
