import React, { useEffect, useState } from 'react';
import { getCurrentUser, getSession } from './lib/auth';
import { LoginPage } from './pages/Login';
import { PricingPage } from './pages/Pricing';
import { SuccessPage } from './pages/Success';
import { DashboardPage } from './pages/Dashboard';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState('dashboard');

  useEffect(() => {
    checkUser();
    
    // Determine current page from URL
    const path = window.location.pathname;
    if (path === '/pricing') {
      setCurrentPage('pricing');
    } else if (path === '/success') {
      setCurrentPage('success');
    } else if (path === '/login') {
      setCurrentPage('login');
    } else {
      setCurrentPage('dashboard');
    }
  }, []);

  const checkUser = async () => {
    try {
      const session = await getSession();
      if (session?.user) {
        setUser(session.user);
      }
    } catch (error) {
      console.error('Error checking user:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAuthSuccess = () => {
    checkUser();
    setCurrentPage('dashboard');
    window.history.pushState({}, '', '/dashboard');
  };

  const handleSignOut = () => {
    setUser(null);
    setCurrentPage('login');
    window.history.pushState({}, '', '/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Handle routing
  if (currentPage === 'pricing') {
    return <PricingPage />;
  }

  if (currentPage === 'success') {
    return <SuccessPage />;
  }

  if (!user) {
    return <LoginPage onSuccess={handleAuthSuccess} />;
  }

  return <DashboardPage user={user} onSignOut={handleSignOut} />;
}

export default App;