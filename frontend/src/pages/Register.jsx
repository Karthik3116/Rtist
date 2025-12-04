import React, { useState, useEffect } from 'react';
import api from '../services/api';

export default function Register() {
  const [form, setForm] = useState({ fullName: '', username: '', email: '', password: '', role: 'customer' });
  const [coords, setCoords] = useState(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => console.log('Location access denied')
      );
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg('');
    try {
      await api.post('/auth/register', { ...form, coords });
      setMsg('Registration successful! Please check your email to verify your account.');
      setForm({ fullName: '', username: '', email: '', password: '', role: 'customer' });
    } catch (err) {
      setMsg(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center py-10">
      <div className="bg-white p-8 rounded-xl shadow-lg w-full max-w-lg border border-slate-100">
        <h2 className="text-3xl font-bold text-center text-slate-800 mb-2">Join Rtist</h2>
        <p className="text-center text-slate-500 mb-6">Connect with creativity</p>

        {msg && <div className={`p-3 rounded-md mb-4 text-sm ${msg.includes('successful') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>{msg}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
              <input value={form.fullName} onChange={e=>setForm({...form, fullName:e.target.value})} className="input-field w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
              <input value={form.username} onChange={e=>setForm({...form, username:e.target.value})} className="input-field w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" required />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
            <input type="email" value={form.email} onChange={e=>setForm({...form, email:e.target.value})} className="input-field w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" required />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input type="password" value={form.password} onChange={e=>setForm({...form, password:e.target.value})} className="input-field w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" required />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">I want to...</label>
            <select value={form.role} onChange={e=>setForm({...form, role:e.target.value})} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white">
              <option value="customer">Hire Artists</option>
              <option value="artist">Sell Art</option>
            </select>
          </div>

          <div className="text-xs text-slate-500 flex items-center gap-1">
             Location detected: {coords ? <span className="text-green-600">Yes</span> : <span className="text-amber-600">Pending/Denied</span>}
          </div>

          <button disabled={loading} className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition font-medium shadow-md disabled:opacity-50">
            {loading ? 'Creating Account...' : 'Register'}
          </button>
        </form>
      </div>
    </div>
  );
}