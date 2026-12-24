import React, { Suspense, lazy, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import LandingPage from './pages/LandingPage';
import ErrorBoundary from './components/ErrorBoundary';

const AuthPage = lazy(() => import('./pages/AuthPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const UploadPage = lazy(() => import('./pages/UploadPage'));
const GalleryPage = lazy(() => import('./pages/GalleryPage'));
const EngineSpecPage = lazy(() => import('./pages/EngineSpecPage'));
const AwcdPage = lazy(() => import('./pages/AwcdPage'));

const RouteFallback = ({ label = 'Loading Varman...', fullScreen = true }) => (
  <div
    className={`${fullScreen ? 'min-h-screen' : 'min-h-[calc(100vh-64px)]'} bg-slate-50 flex items-center justify-center text-slate-700 font-mono text-xs`}
  >
    {label}
  </div>
);

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);
  if (loading) return <RouteFallback label="Verifying Authentication..." />;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <>
      <Navbar />
      <div className="app-container">
        <Sidebar />
        <div className="flex-1 md:pl-64 min-h-[calc(100vh-64px)] w-full relative">
          <Suspense fallback={<RouteFallback label="Loading Workspace..." fullScreen={false} />}>
            {children}
          </Suspense>
        </div>
      </div>
    </>
  );
};

const AppRoutes = () => {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return <RouteFallback label="Initializing Varman..." />;
  }

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route
        path="/login"
        element={
          <Suspense fallback={<RouteFallback label="Loading Sign In..." />}>
            <AuthPage />
          </Suspense>
        }
      />
      <Route
        path="/register"
        element={
          <Suspense fallback={<RouteFallback label="Loading Registration..." />}>
            <AuthPage initialMode="register" />
          </Suspense>
        }
      />
      <Route
        path="/signup"
        element={
          <Suspense fallback={<RouteFallback label="Loading Registration..." />}>
            <AuthPage initialMode="register" />
          </Suspense>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <Suspense fallback={<RouteFallback label="Loading Account Recovery..." />}>
            <AuthPage initialMode="forgot" />
          </Suspense>
        }
      />
      <Route
        path="/spec"
        element={
          <Suspense fallback={<RouteFallback label="Loading Engine Spec..." />}>
            <EngineSpecPage />
          </Suspense>
        }
      />
      <Route
        path="/awcd"
        element={
          <Suspense fallback={<RouteFallback label="Loading AWCD Documentation..." />}>
            <AwcdPage />
          </Suspense>
        }
      />
      <Route path="/docs" element={<Navigate to="/awcd" replace />} />
      <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/upload" element={<ProtectedRoute><UploadPage /></ProtectedRoute>} />
      <Route path="/gallery" element={<ProtectedRoute><GalleryPage /></ProtectedRoute>} />
      
      {/* Default route */}
      <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
    </Routes>
  );
};

const App = () => {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
          <Toaster 
            position="bottom-right" 
            toastOptions={{
              style: {
                background: '#0F172A',
                color: '#FFFFFF',
                border: '1px solid #334155',
                borderRadius: '12px',
                padding: '12px 16px',
                fontSize: '0.85rem',
              },
              success: {
                iconTheme: {
                  primary: '#10B981',
                  secondary: '#0F172A',
                },
              },
              error: {
                iconTheme: {
                  primary: '#EF4444',
                  secondary: '#0F172A',
                },
              },
            }} 
          />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;