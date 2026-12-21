import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppShellSkeleton } from './components/Skeleton';

// Public pages
const Landing = lazy(() => import('./pages/public/Landing').then((m) => ({ default: m.Landing })));
const PublicVerify = lazy(() => import('./pages/public/PublicVerify').then((m) => ({ default: m.PublicVerify })));
const PublicReviews = lazy(() => import('./pages/public/PublicReviews').then((m) => ({ default: m.PublicReviews })));

// Auth pages
const Login = lazy(() => import('./pages/auth/Login').then((m) => ({ default: m.Login })));
const RegisterCustomer = lazy(() => import('./pages/auth/RegisterCustomer').then((m) => ({ default: m.RegisterCustomer })));
const RegisterRetailer = lazy(() => import('./pages/auth/RegisterRetailer').then((m) => ({ default: m.RegisterRetailer })));
const VerifyEmail = lazy(() => import('./pages/auth/VerifyEmail').then((m) => ({ default: m.VerifyEmail })));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword').then((m) => ({ default: m.ForgotPassword })));

// Admin pages
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
const RetailerApplications = lazy(() => import('./pages/admin/RetailerApplications').then((m) => ({ default: m.RetailerApplications })));
const CustomerList = lazy(() => import('./pages/admin/CustomerList').then((m) => ({ default: m.CustomerList })));
const PlatformClaims = lazy(() => import('./pages/admin/PlatformClaims').then((m) => ({ default: m.PlatformClaims })));
const AuditLogs = lazy(() => import('./pages/admin/AuditLogs').then((m) => ({ default: m.AuditLogs })));

// Retailer pages
const RetailerDashboard = lazy(() => import('./pages/retailer/RetailerDashboard').then((m) => ({ default: m.RetailerDashboard })));
const PosBilling = lazy(() => import('./pages/retailer/PosBilling').then((m) => ({ default: m.PosBilling })));
const BillList = lazy(() => import('./pages/retailer/BillList').then((m) => ({ default: m.BillList })));
const ProductManagement = lazy(() => import('./pages/retailer/ProductManagement').then((m) => ({ default: m.ProductManagement })));
const PurchaseList = lazy(() => import('./pages/retailer/PurchaseList').then((m) => ({ default: m.PurchaseList })));
const RetailerClaims = lazy(() => import('./pages/retailer/RetailerClaims').then((m) => ({ default: m.RetailerClaims })));
const RetailerProfile = lazy(() => import('./pages/retailer/RetailerProfile').then((m) => ({ default: m.RetailerProfile })));
const SubscriptionPlans = lazy(() => import('./pages/retailer/SubscriptionPlans').then((m) => ({ default: m.SubscriptionPlans })));

// Customer pages
const CustomerDashboard = lazy(() => import('./pages/customer/CustomerDashboard').then((m) => ({ default: m.CustomerDashboard })));
const CustomerWarranties = lazy(() => import('./pages/customer/CustomerWarranties').then((m) => ({ default: m.CustomerWarranties })));
const FindAndLinkPurchases = lazy(() => import('./pages/customer/FindAndLinkPurchases').then((m) => ({ default: m.FindAndLinkPurchases })));
const SubmitClaim = lazy(() => import('./pages/customer/SubmitClaim').then((m) => ({ default: m.SubmitClaim })));
const CustomerClaims = lazy(() => import('./pages/customer/CustomerClaims').then((m) => ({ default: m.CustomerClaims })));
const CustomerProfile = lazy(() => import('./pages/customer/CustomerProfile').then((m) => ({ default: m.CustomerProfile })));
const NotificationsPage = lazy(() => import('./pages/customer/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));

const PUBLIC_PATHS = [
  '/',
  '/reviews',
  '/login',
  '/register',
  '/register/retailer',
  '/verify-email',
  '/forgot-password',
];

const AuthNavigationListener: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleUnauthorized = () => {
      const path = location.pathname;
      const isPublic = PUBLIC_PATHS.includes(path) || path.startsWith('/verify/');
      if (!isPublic) {
        navigate('/login', { state: { from: location }, replace: true });
      }
    };
    window.addEventListener('warrantrack:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('warrantrack:unauthorized', handleUnauthorized);
  }, [navigate, location]);

  return null;
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <NotificationProvider>
            <BrowserRouter>
            <AuthNavigationListener />
            <Suspense fallback={<AppShellSkeleton />}>
              <Routes>
                {/* Public standalone */}
                <Route path="/verify/:qrToken" element={<PublicVerify />} />

                {/* Layout wrapper */}
                <Route element={<Layout />}>
                  <Route path="/" element={<Landing />} />
                  <Route path="/reviews" element={<PublicReviews />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<RegisterCustomer />} />
                  <Route path="/register/retailer" element={<RegisterRetailer />} />
                  <Route path="/verify-email" element={<VerifyEmail />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />

                  {/* Admin Routes */}
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AdminDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/retailers"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <RetailerApplications />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/customers"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <CustomerList />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/claims"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <PlatformClaims />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/audit-logs"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AuditLogs />
                      </ProtectedRoute>
                    }
                  />

                  {/* Retailer Routes */}
                  <Route
                    path="/retailer"
                    element={
                      <ProtectedRoute allowedRoles={['RETAILER']}>
                        <RetailerDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/retailer/pos"
                    element={
                      <ProtectedRoute allowedRoles={['RETAILER']}>
                        <PosBilling />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/retailer/bills"
                    element={
                      <ProtectedRoute allowedRoles={['RETAILER']}>
                        <BillList />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/retailer/products"
                    element={
                      <ProtectedRoute allowedRoles={['RETAILER']}>
                        <ProductManagement />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/retailer/register-purchase"
                    element={<Navigate to="/retailer/pos" replace />}
                  />
                  <Route
                    path="/retailer/purchases"
                    element={
                      <ProtectedRoute allowedRoles={['RETAILER']}>
                        <PurchaseList />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/retailer/claims"
                    element={
                      <ProtectedRoute allowedRoles={['RETAILER']}>
                        <RetailerClaims />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/retailer/profile"
                    element={
                      <ProtectedRoute allowedRoles={['RETAILER']}>
                        <RetailerProfile />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/retailer/subscription"
                    element={
                      <ProtectedRoute allowedRoles={['RETAILER']}>
                        <SubscriptionPlans />
                      </ProtectedRoute>
                    }
                  />

                  {/* Customer Routes */}
                  <Route
                    path="/customer"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <CustomerDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/warranties"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <CustomerWarranties />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/find-purchases"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <FindAndLinkPurchases />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/claim-purchase"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <FindAndLinkPurchases />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/submit-claim"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <SubmitClaim />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/claims"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <CustomerClaims />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/profile"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <CustomerProfile />
                      </ProtectedRoute>
                    }
                  />

                  {/* Shared Authenticated Routes */}
                  <Route
                    path="/notifications"
                    element={
                      <ProtectedRoute>
                        <NotificationsPage />
                      </ProtectedRoute>
                    }
                  />
                </Route>

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </NotificationProvider>
      </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
};

export default App;
