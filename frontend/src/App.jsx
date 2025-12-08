import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import LoginPage from './pages/login/LoginPage.jsx';

// Home pages
import OwnerHomePage from './pages/homepages/OwnerHomePage.jsx';
import ManagerHomePage from './pages/homepages/ManagerHomePage.jsx';
import StaffHomePage from './pages/homepages/StaffHomePage.jsx';

// Product pages
import ProductsMainPage from './pages/products/ProductsMainPage.jsx';
import ProductCreationPage from './pages/products/ProductCreationPage.jsx';

// Order pages
import OrderMainPage from './pages/orders/Orders.jsx';
import OrderCreationPage from './pages/orders/OrderCreationPage.jsx';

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
    return <div className="flex items-center justify-center h-screen text-2xl font-semibold">Loading...</div>;
  }

  // if (user) {
  //   switch (user.role) {
  //     case 'SUPER_ADMIN':
  //         return <ManagerHomePage user={user} setUser={setUser} />;
  //     case 'BUSINESS_ADMIN':
  //         return <OwnerHomePage user={user} setUser={setUser} />;
  //     case 'MANAGER':
  //         return <ManagerHomePage user={user} setUser={setUser} />;
  //     case 'WORKER':
  //         return <StaffHomePage user={user} setUser={setUser} />;
  //     default:
  //         return <LoginPage setUser={setUser} />;
  //   }
  // } else {
  //     return <LoginPage setUser={setUser} />;
  // }
  return (
    <BrowserRouter>
      <Routes>

        {/* PUBLIC ROUTE */}
        {!user && (
          <Route path="/login" element={<LoginPage setUser={setUser} />} />
        )}

        {/* STAFF ROUTES */}
        {user?.role === "WORKER" && (
          <>
          <Route path="/" element={<StaffHomePage user={user} setUser={setUser} />} />
          <Route path="/orders" element={<OrderMainPage user={user} setUser={setUser} />} />
          <Route path="/orders/create" element={<OrderCreationPage user={user} setUser={setUser} />} />
          </>
        )}

        {/* MANAGER ROUTES */}
        {user?.role === "MANAGER" && (
          <>
            <Route path="/" element={<ManagerHomePage user={user} setUser={setUser} />} />
            <Route path="/products" element={<ProductsMainPage user={user} />} />
            <Route path="/products/add" element={<ProductCreationPage user={user} />} />
            <Route path="/products/1" element={<ProductCreationPage user={user} />} />
            <Route path="/orders" element={<OrderMainPage user={user} setUser={setUser} />} />
            <Route path="/orders/create" element={<OrderCreationPage user={user} setUser={setUser} />} />
          </>
        )}

        {/* OWNER ROUTES */}
        {user?.role === "BUSINESS_ADMIN" && (
          <>
          <Route path="/orders" element={<OrderMainPage user={user} setUser={setUser} />} />
          <Route path="/" element={<OwnerHomePage user={user} setUser={setUser} />} />
          <Route path="/orders/create" element={<OrderCreationPage user={user} setUser={setUser} />} />
          </>
        )}

        {/* SUPER ADMIN ROUTES */}
        {user?.role === "SUPER_ADMIN" && (
          <>
            <Route path="/orders" element={<OrderMainPage user={user} setUser={setUser} />} />
            <Route path="/" element={<ManagerHomePage user={user} setUser={setUser} />} />
            <Route path="/products" element={<ProductsMainPage user={user} />} />
            <Route path="/products/add" element={<ProductCreationPage user={user} />} />
            <Route path="/products/1" element={<ProductCreationPage user={user} />} />
            <Route path="/orders/create" element={<OrderCreationPage user={user} setUser={setUser} />} />
          </>
        )}

        {/* DEFAULT: If path not matched → redirect */}
        <Route path="*" element={<Navigate to={user ? "/" : "/login"} />} />
      </Routes>
    </BrowserRouter>
  )

}

export default App;