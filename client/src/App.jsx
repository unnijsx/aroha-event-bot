import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import { message } from 'antd';

import LoadingScreen from './components/LoadingScreen';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check local storage
    const savedUser = localStorage.getItem('aroha_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }

    // Simulate loading delay for aesthetic (or removing actual async check if any)
    setTimeout(() => setLoading(false), 2000);
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('aroha_user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('aroha_user');
    message.info('Logged out successfully');
  };

  if (loading) return <LoadingScreen />;

  return (
    <Router>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" /> : <Login onLogin={handleLogin} />} />
        <Route path="/*" element={user ? <Dashboard user={user} onLogout={handleLogout} /> : <Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;
