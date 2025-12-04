import React, { useEffect, useState } from 'react';
import api from '../services/api';
import ArtistCard from '../components/ArtistCard';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

export default function Home() {
  const { user, loading: authLoading } = useAuth();
  
  if (authLoading) return <div>Loading...</div>;

  // Decide which view to render based on Role
  if (user && user.role === 'artist') {
    return <ArtistDashboard user={user} />;
  }

  return <Marketplace />;
}

// --- SUB-COMPONENT: Marketplace (For Customers) ---
function Marketplace() {
  const [artists, setArtists] = useState([]);
  const [sort, setSort] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchArtists = async () => {
      try {
        const q = sort ? `?sortBy=${sort}` : '';
        const res = await api.get(`/users/search${q}`);
        setArtists(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchArtists();
  }, [sort]);

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Find Top Creatives</h1>
          <p className="text-slate-500 mt-1">Hire the best artists for your next project</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-600 text-sm font-medium">Sort by:</span>
          <select 
            value={sort} 
            onChange={e => setSort(e.target.value)} 
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 bg-white"
          >
            <option value="">Recommended</option>
            <option value="price">Price (Low to High)</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {artists.map(a => <ArtistCard key={a._id} artist={a} />)}
        </div>
      )}
    </div>
  );
}

// --- SUB-COMPONENT: Artist Dashboard (For Artists) ---
function ArtistDashboard({ user }) {
  const [stats, setStats] = useState({ orders: 0, pending: 0, earnings: 0 });
  const [recentOrders, setRecentOrders] = useState([]);

  useEffect(() => {
    // Fetch Artist Stats (Mock logic using orders endpoint for now)
    const loadStats = async () => {
      try {
        const res = await api.get('/orders/my');
        const orders = res.data;
        const pending = orders.filter(o => o.status === 'pending').length;
        const completed = orders.filter(o => o.status === 'completed');
        const earnings = completed.reduce((acc, curr) => acc + (curr.price || 0), 0);
        
        setStats({ orders: orders.length, pending, earnings });
        setRecentOrders(orders.slice(0, 5)); // Top 5 recent
      } catch (e) {
        console.error("Dashboard load failed", e);
      }
    };
    loadStats();
  }, []);

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl p-8 text-white shadow-lg">
        <h1 className="text-3xl font-bold">Welcome back, {user.fullName}!</h1>
        <p className="opacity-90 mt-2">Here is what's happening with your creative studio today.</p>
        <div className="mt-6 flex gap-4">
          <Link to="/upload" className="bg-white text-indigo-600 px-5 py-2 rounded-lg font-semibold hover:bg-slate-100 transition">
            + Upload New Work
          </Link>
          <Link to="/profile" className="bg-indigo-700 text-white px-5 py-2 rounded-lg font-semibold hover:bg-indigo-800 transition">
            Edit Profile
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <div className="text-slate-500 text-sm font-medium">Total Earnings</div>
          <div className="text-3xl font-bold text-slate-800 mt-1">${stats.earnings}</div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <div className="text-slate-500 text-sm font-medium">Active Orders</div>
          <div className="text-3xl font-bold text-slate-800 mt-1">{stats.pending}</div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <div className="text-slate-500 text-sm font-medium">Total Projects</div>
          <div className="text-3xl font-bold text-slate-800 mt-1">{stats.orders}</div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-slate-800">Recent Job Requests</h2>
          <Link to="/orders" className="text-indigo-600 font-medium hover:underline">View All</Link>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          {recentOrders.length === 0 ? (
            <div className="p-8 text-center text-slate-500">No orders yet.</div>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="p-4 text-xs font-semibold text-slate-500 uppercase">Client</th>
                  <th className="p-4 text-xs font-semibold text-slate-500 uppercase">Project</th>
                  <th className="p-4 text-xs font-semibold text-slate-500 uppercase">Price</th>
                  <th className="p-4 text-xs font-semibold text-slate-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map(o => (
                  <tr key={o._id} className="hover:bg-slate-50">
                    <td className="p-4 text-slate-700 font-medium">{o.customer?.username || 'Client'}</td>
                    <td className="p-4 text-slate-600">{o.title}</td>
                    <td className="p-4 text-slate-800">${o.price}</td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                        o.status==='completed'?'bg-green-100 text-green-700':
                        o.status==='pending'?'bg-yellow-100 text-yellow-700':'bg-gray-100 text-gray-700'
                      }`}>{o.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}