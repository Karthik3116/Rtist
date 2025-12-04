import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import VerifyEmail from './pages/VerifyEmail'; // New page
import Home from './pages/Home';
import ArtistProfile from './pages/ArtistProfile';
import Orders from './pages/Orders';
import Upload from './pages/Upload';
import Warehouse from './pages/WareHouse'; // <--- IMPORT THIS
import Profile from './pages/Profile';
import { AuthProvider, useAuth } from './context/AuthContext';
import OrderSession from './pages/OrderSession'; // New Import
// Protected Route Wrapper
const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  return children;
};

export default function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/artist/:id" element={<ArtistProfile />} />
            
            {/* Protected Routes */}
            <Route path="/warehouse" element={<ProtectedRoute><Warehouse /></ProtectedRoute>} /> {/* <--- NEW ROUTE */}
            <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
            <Route path="/orders/:id" element={<ProtectedRoute><OrderSession /></ProtectedRoute>} />
            <Route path="/upload" element={<ProtectedRoute><Upload /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          </Routes>
        </div>
      </div>
    </AuthProvider>
  );
}