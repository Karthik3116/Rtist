import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // --- NEW: Helper to construct the correct Image URL ---
  const getAvatarUrl = (path) => {
    if (!path) return `https://ui-avatars.com/api/?name=${user?.username || 'User'}&background=random`;
    if (path.startsWith('http')) return path;
    
    // Get Backend URL (e.g., http://localhost:4000)
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
    const SERVER_URL = API_URL.replace('/api', '');
    
    return `${SERVER_URL}${path}`;
  };
  // -----------------------------------------------------

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
              Rtist
            </Link>
          </div>

          {/* Navigation Links */}
          <div className="flex items-center space-x-6">
            <Link to="/" className="text-slate-600 hover:text-indigo-600 font-medium transition">
              {user?.role === 'artist' ? 'Dashboard' : 'Explore'}
            </Link>

            {user ? (
              <>
                {user.role === 'artist' && (
                  <Link to="/upload" className="text-slate-600 hover:text-indigo-600 font-medium transition">
                    Upload Work
                  </Link>
                )}
                
                <Link to="/orders" className="text-slate-600 hover:text-indigo-600 font-medium transition">
                  {user.role === 'artist' ? 'Job Requests' : 'My Orders'}
                </Link>

                <Link to="/warehouse" className="text-slate-600 hover:text-indigo-600 font-medium transition">
                    {user.role === 'artist' ? 'Studio Warehouse' : 'Explore'}
                </Link>

                {/* Profile Dropdown Area */}
                <div className="relative group flex items-center gap-2 cursor-pointer">
                  <span className="text-sm font-semibold text-slate-700">{user.username}</span>
                  
                  {/* --- UPDATED IMAGE SOURCE --- */}
                  <img 
                    src={getAvatarUrl(user.avatarUrl)} 
                    className="h-9 w-9 rounded-full object-cover border border-slate-300 bg-slate-100" 
                    alt="Profile" 
                    onError={(e) => {
                        e.target.onerror = null; 
                        e.target.src = `https://ui-avatars.com/api/?name=${user.username}&background=random`;
                    }}
                  />
                  {/* ---------------------------- */}
                  
                  {/* Dropdown Menu */}
                  <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-lg shadow-xl border border-slate-100 hidden group-hover:block overflow-hidden">
                    <Link to="/profile" className="block px-4 py-3 text-sm text-slate-700 hover:bg-slate-50">
                      Profile Settings
                    </Link>
                    <div className="border-t border-slate-100"></div>
                    <button onClick={handleLogout} className="block w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition">
                      Logout
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <Link to="/login" className="px-4 py-2 text-indigo-600 font-medium hover:bg-indigo-50 rounded-lg transition">
                  Login
                </Link>
                <Link to="/register" className="px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition shadow-md shadow-indigo-200">
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}