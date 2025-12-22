import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import LoginPage from './pages/login/LoginPage.jsx';

import OwnerHomePage from './pages/homepages/OwnerHomePage.jsx';
import ManagerHomePage from './pages/homepages/ManagerHomePage.jsx';
import StaffHomePage from './pages/homepages/StaffHomePage.jsx';
import SuperAdminHomePage from './pages/homepages/SuperAdminHomePage.jsx';

import ProductsMainPage from './pages/products/ProductsMainPage.jsx';
import ProductCreationPage from './pages/products/ProductCreationPage.jsx';
import ProductEditPage from './pages/products/ProductEditPage.jsx';

import ServiceMainPage from './pages/services/ServiceMainPage.jsx';
import ServiceCreationPage from './pages/services/ServiceCreationPage.jsx';
import ServiceEditPage from './pages/services/ServiceEditPage.jsx';

// Order pages
import OrderMainPage from './pages/orders/Orders.jsx';
import OrderCreationPage from './pages/orders/OrderCreationPage.jsx';
import ClosedOrdersPage from './pages/orders/ClosedOrdersPage.jsx';

import Staff from './pages/Staff.jsx';
import Business from './pages/Business.jsx';
import Taxes from './pages/Taxes.jsx';

import DiscountMainPage from './pages/discounts/DiscountMainPage.jsx';
import DiscountCreationPage from './pages/discounts/DiscountCreationPage.jsx';
import ReservationsPage from "./pages/reservations/ReservationsPage";

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedBusiness, setSelectedBusiness] = useState(null);

  const [businessSector, setBusinessSector] = useState(null);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me', {
          credentials: 'include'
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

  useEffect(() => {
    const checkBusinessSector = async () => {
      try {
        const res = await fetch('/api/business/sector', {
          credentials: 'include'
        });
        
        if (res.ok) {
          const data = await res.json();
          setBusinessSector(data.sector);
        } else {
          setBusinessSector(null);
        }
      } catch (error) {
        console.error('Business sector check failed:', error);
        setBusinessSector(null);
      } finally {
        // setLoading(false);
      }
    }

    if (user && user.role !== "SUPER_ADMIN") {
      checkBusinessSector();
    }
  }, [user]);

  if (loading) {
    return <div className="flex items-center justify-center h-screen text-2xl font-semibold">Loading...</div>;
  }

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
            <Route path="/orders" element={<OrderMainPage user={user} />} />
            <Route path="/orders/create" element={<OrderCreationPage user={user} />} />
            <Route path="/orders/:id" element={<OrderCreationPage user={user} />} />
            <Route path="/orders/closed" element={<ClosedOrdersPage user={user} />} />

            <Route path="/reservations" element={<ReservationsPage user={user}/>} />
          </>
        )}

        {/* MANAGER ROUTES */}
        {user?.role === "MANAGER" && (
          <>
            <Route path="/" element={<ManagerHomePage user={user} setUser={setUser} businessSector={businessSector} />} />

            <Route path="/products" element={businessSector === "CATERING" ? <ProductsMainPage user={user} /> : <ServiceMainPage user={user} />} />
            <Route path="/products/add" element={businessSector === "CATERING" ? <ProductCreationPage user={user} /> : <ServiceCreationPage user={user} />} />
            <Route path="/products/:id" element={businessSector === "CATERING" ? <ProductEditPage user={user} /> : <ServiceEditPage user={user} />} />

            <Route path="/orders" element={<OrderMainPage user={user} />} />
            <Route path="/orders/create" element={<OrderCreationPage user={user} />} />
            <Route path="/orders/:id" element={<OrderCreationPage user={user} />} />
            <Route path="/discounts" element={<DiscountMainPage user={user}/>}/>
            <Route path="/discounts/create" element={<DiscountCreationPage user={user} />}/>
            <Route path="/discounts/edit/:id" element={<DiscountCreationPage user={user} />} />
            <Route path="/orders/closed" element={<ClosedOrdersPage user={user}/>} />
            <Route path="/reservations" element={<ReservationsPage user={user}/>} />
          </>
        )}       


        {/* OWNER ROUTES */}
        {user?.role === "BUSINESS_ADMIN" && (
          <>
            <Route path="/" element={<OwnerHomePage user={user} setUser={setUser} />} />

            <Route path="/business" element={
              <Business
                user={user}
                setUser={setUser}
                setSelectedBusiness={setSelectedBusiness}
              />
            } />

            {/* CHECK WHETHER IT IS NEEDED */}
            <Route path="/products" element={businessSector === "CATERING" ? <ProductsMainPage user={user} /> : <ServiceMainPage user={user} />} />
            <Route path="/products/add" element={businessSector === "CATERING" ? <ProductCreationPage user={user} /> : <ServiceCreationPage user={user} />} />

            <Route path="/orders" element={<OrderMainPage user={user} />} />
            <Route path="/orders/closed" element={<ClosedOrdersPage user={user} />} />

            <Route path="/reservations" element={<ReservationsPage user={user}/>} />

            <Route path="/staff" element={
              <Staff
                user={user}
                setUser={setUser}
                selectedBusiness={selectedBusiness}
                setSelectedBusiness={setSelectedBusiness}
              />
            } />

            <Route path="/taxes" element={<Taxes user={user} />} />
            <Route path="/discounts" element={<DiscountMainPage user={user} />}/>
            <Route path="/discounts/create" element={<DiscountCreationPage user={user} />}/>
            <Route path="/discounts/edit/:id" element={<DiscountCreationPage user={user} />} />
          </>
        )}



        {/* SUPER ADMIN ROUTES */}
        {user?.role === "SUPER_ADMIN" && (
          <>
            <Route 
              path="/" 
              element={
                <SuperAdminHomePage 
                  user={user} 
                  setUser={setUser}
                  selectedBusiness={selectedBusiness}
                  setSelectedBusiness={setSelectedBusiness}
                />
              } 
            />
            <Route 
              path="/business" 
              element={
                <Business 
                  user={user} 
                  setUser={setUser} 
                  setSelectedBusiness={setSelectedBusiness}
                />
              } 
            />
            <Route 
              path="/staff" 
              element={
                <Staff 
                  user={user} 
                  setUser={setUser} 
                  selectedBusiness={selectedBusiness}
                  setSelectedBusiness={setSelectedBusiness}
                />
              } 
            />
          </>
        )}

        {/* DEFAULT: If path not matched → redirect */}
        <Route path="*" element={<Navigate to={user ? "/" : "/login"} />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App;