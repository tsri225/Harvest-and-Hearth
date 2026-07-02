import React, { useState, useEffect } from 'react';
import Login from './Login';
import Register from './Register';
import FarmerDashboard from './FarmerDashboard';
import RestaurantDashboard from './RestaurantDashboard';
import CustomerDashboard from './CustomerDashboard';
import { setAuthToken } from './api';

function App() {
  const [user, setUser] = useState(null);
  const [showRegister, setShowRegister] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));
    if (token && user) {
      setAuthToken(token);
      setUser(user);
    }
  }, []);

  const handleLogin = (user, token) => {
    setUser(user);
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setAuthToken(token);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setAuthToken(null);
  };

  if (!user) {
    return showRegister ? (
      <Register onRegister={() => setShowRegister(false)} />
    ) : (
      <Login onLogin={handleLogin} onShowRegister={() => setShowRegister(true)} />
    );
  }

  if (user.role === 'farmer') {
    return <FarmerDashboard user={user} onLogout={handleLogout} />;
  }

  if (user.role === 'restaurant') {
    return <RestaurantDashboard user={user} onLogout={handleLogout} />;
  }
  if (user.role === 'customer') {
    return <CustomerDashboard user={user} onLogout={handleLogout} />;
  }

  return <div>Unknown role</div>;
 
}

export default App;
