import { useState, useEffect } from 'react';
import LoginPage from './pages/login/LoginPage.jsx';
import HomePage from './pages/homepages/HomePage.jsx';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me', {
          credentials: 'include' //includes cookies
        });
        
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        } else {
          setUser(null);
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  if (loading) {
    return <div>Loading...</div>;
  }

  return user ? <HomePage user={user} setUser={setUser} /> : <LoginPage setUser={setUser} />;
}

export default App;