import { useState, useEffect } from 'react';
import LoginPage from './pages/login/LoginPage.jsx';
import OwnerHomePage from './pages/homepages/OwnerHomePage.jsx';
import ManagerHomePage from './pages/homepages/ManagerHomePage.jsx';
import StaffHomePage from './pages/homepages/StaffHomePage.jsx';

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

  if (user) {
    switch (user.role) {
      case 'SUPER_ADMIN':
          return <OwnerHomePage user={user} setUser={setUser} />;
      case 'BUSINESS_ADMIN':
          return <OwnerHomePage user={user} setUser={setUser} />;
      case 'MANAGER':
          return <ManagerHomePage user={user} setUser={setUser} />;
      case 'WORKER':
          return <StaffHomePage user={user} setUser={setUser} />;
      default:
          return <LoginPage setUser={setUser} />;
    }
  } else {
      return <LoginPage setUser={setUser} />;
  }

}

export default App;