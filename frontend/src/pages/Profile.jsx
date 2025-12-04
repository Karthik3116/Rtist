import React, { useEffect, useState, useRef } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user, login } = useAuth();
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Reference for the hidden file input
  const fileInputRef = useRef(null);

  // --- HELPER: Construct Image URL ---
  const getImageUrl = (path) => {
    if (!path) return `https://ui-avatars.com/api/?name=${formData.username || 'User'}&background=random`;
    if (path.startsWith('http')) return path;

    // Build Backend URL
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
    const BASE_URL = API_URL.replace('/api', ''); // http://localhost:4000

    return `${BASE_URL}${path}`;
  };
  // ----------------------------------

  useEffect(() => {
    async function load() {
      if (!user) return;
      try {
        const res = await api.get(`/users/${user.id}`);
        setFormData(res.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await api.put('/users/me', formData);
      const token = localStorage.getItem('token');
      // Update global context so Navbar updates too
      login(res.data, token); 
      setEditing(false);
      alert('Profile updated successfully!');
    } catch (e) {
      console.error(e);
      alert(e.response?.data?.error || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const fd = new FormData();
    fd.append('avatar', file);

    setUploadingAvatar(true);
    try {
      const res = await api.post('/users/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      // Update Local State
      setFormData(prev => ({ ...prev, avatarUrl: res.data.avatarUrl }));
      
      // Update Global Context (this fixes the Navbar instantly)
      const token = localStorage.getItem('token');
      login(res.data, token);

    } catch (err) {
      console.error(err);
      alert('Failed to upload image');
    } finally {
      setUploadingAvatar(false);
    }
  };

  if (loading) return (
    <div className="flex justify-center items-center h-[60vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
            <h1 className="text-3xl font-bold text-slate-800">My Profile</h1>
            <p className="text-slate-500 mt-1">Manage your account settings and public profile</p>
        </div>
        <button 
          onClick={() => editing ? handleSave() : setEditing(true)}
          disabled={saving}
          className={`px-6 py-2.5 rounded-lg font-semibold transition shadow-sm flex items-center gap-2 ${
            editing 
              ? 'bg-emerald-600 text-white hover:bg-emerald-700' 
              : 'bg-indigo-600 text-white hover:bg-indigo-700'
          }`}
        >
          {saving ? 'Saving...' : editing ? (
            <><span>✓</span> Save Changes</>
          ) : (
            <><span>✎</span> Edit Profile</>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Avatar & Status */}
        <div className="lg:col-span-1 space-y-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 text-center">
                
                {/* --- AVATAR DISPLAY --- */}
                <div className="relative inline-block group">
                    <img 
                        // Add cache buster ?t=Date.now() to force refresh if URL is same
                        src={`${getImageUrl(formData.avatarUrl)}?t=${Date.now()}`} 
                        alt="Profile" 
                        className="w-32 h-32 rounded-full object-cover border-4 border-slate-50 mx-auto mb-4 bg-slate-200"
                        onError={(e) => {
                          e.target.onerror = null; 
                          e.target.src = `https://ui-avatars.com/api/?name=${formData.username}&background=random`;
                        }}
                    />
                    
                    {/* Camera Overlay (Visible only when Editing) */}
                    {editing && (
                      <>
                        <div 
                          onClick={() => fileInputRef.current.click()}
                          className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition duration-300 mb-4 border-4 border-transparent"
                        >
                          {uploadingAvatar ? (
                             <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                          ) : (
                             <span className="text-white text-2xl font-bold">📷</span>
                          )}
                        </div>
                        <input 
                          type="file" 
                          ref={fileInputRef} 
                          onChange={handleAvatarChange} 
                          hidden 
                          accept="image/*"
                        />
                      </>
                    )}
                    
                    <div className="absolute bottom-4 right-0 bg-green-500 w-5 h-5 rounded-full border-4 border-white" title="Online"></div>
                </div>
                {/* ---------------------- */}

                <h2 className="text-xl font-bold text-slate-800">{formData.fullName}</h2>
                <p className="text-indigo-600 font-medium">@{formData.username}</p>
                
                <div className="mt-4 flex justify-center gap-2">
                    <span className="px-3 py-1 bg-slate-100 text-slate-600 text-xs font-bold uppercase rounded-full tracking-wide">
                        {formData.role}
                    </span>
                    {formData.isVerified && (
                        <span className="px-3 py-1 bg-blue-50 text-blue-600 text-xs font-bold uppercase rounded-full tracking-wide">
                            Verified
                        </span>
                    )}
                </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="font-semibold text-slate-800 mb-4">Account Details</h3>
                <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                        <span className="text-slate-500">Member Since</span>
                        <span className="text-slate-800">{new Date(formData.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-slate-500">Location</span>
                        <span className="text-slate-800">{formData.location?.country || 'Unknown'}</span>
                    </div>
                </div>
            </div>
        </div>

        {/* Right Column: Form Inputs */}
        <div className="lg:col-span-2">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="text-lg font-bold text-slate-800 mb-6 pb-4 border-b border-slate-100">Personal Information</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div className="space-y-1">
                        <label className="text-sm font-semibold text-slate-700">Full Name</label>
                        <input 
                            value={formData.fullName || ''} 
                            disabled={!editing} 
                            onChange={e=>setFormData({...formData, fullName: e.target.value})} 
                            className={editing ? "input-active" : "input-disabled"} 
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-sm font-semibold text-slate-700">Username</label>
                        <input 
                            value={formData.username || ''} 
                            disabled={!editing} 
                            onChange={e=>setFormData({...formData, username: e.target.value})} 
                            className={editing ? "input-active" : "input-disabled"} 
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-sm font-semibold text-slate-700">Email Address</label>
                        <input 
                            value={formData.email || ''} 
                            disabled 
                            className="input-disabled opacity-70 cursor-not-allowed" 
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-sm font-semibold text-slate-700">Mobile Number</label>
                        <input 
                            value={formData.mobile || ''} 
                            disabled={!editing} 
                            onChange={e=>setFormData({...formData, mobile: e.target.value})} 
                            className={editing ? "input-active" : "input-disabled"} 
                            placeholder="+1 (555) 000-0000"
                        />
                    </div>
                </div>

                {user.role === 'artist' && (
                    <>
                        <h3 className="text-lg font-bold text-slate-800 mb-6 pt-6 pb-4 border-b border-slate-100">Artist Settings</h3>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                            <div className="space-y-1">
                                <label className="text-sm font-semibold text-slate-700">Base Price ($)</label>
                                <div className="relative">
                                    <span className="absolute left-3 top-2.5 text-slate-400">$</span>
                                    <input 
                                        type="number"
                                        value={formData.pricePerArt || ''} 
                                        disabled={!editing} 
                                        onChange={e=>setFormData({...formData, pricePerArt: e.target.value})} 
                                        className={`${editing ? "input-active" : "input-disabled"} pl-7`} 
                                    />
                                </div>
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-semibold text-slate-700">Avg. Delivery (Days)</label>
                                <input 
                                    type="number"
                                    value={formData.avgCompletionDays || ''} 
                                    disabled={!editing} 
                                    onChange={e=>setFormData({...formData, avgCompletionDays: e.target.value})} 
                                    className={editing ? "input-active" : "input-disabled"} 
                                />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-sm font-semibold text-slate-700">Artist Bio</label>
                            <textarea 
                                rows="4"
                                value={formData.bio || ''} 
                                disabled={!editing} 
                                onChange={e=>setFormData({...formData, bio: e.target.value})} 
                                className={editing ? "input-active" : "input-disabled"} 
                                placeholder="Tell clients about your style, experience, and what you love to create..."
                            />
                        </div>
                    </>
                )}
            </div>
        </div>
      </div>

      <style>{`
        .input-active { @apply w-full px-4 py-2.5 border border-indigo-300 rounded-lg focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none bg-white transition text-slate-800; }
        .input-disabled { @apply w-full px-4 py-2.5 border border-slate-200 bg-slate-50 rounded-lg text-slate-600; }
      `}</style>
    </div>
  );
}