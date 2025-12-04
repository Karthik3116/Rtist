import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function Orders() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    api.get('/orders/my').then(res => setOrders(res.data)).catch(console.error);
  }, []);

  const getStatusBadge = (status) => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-800',
      in_progress: 'bg-blue-100 text-blue-800',
      delivered: 'bg-purple-100 text-purple-800',
      completed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase ${styles[status] || 'bg-gray-100'}`}>{status.replace('_', ' ')}</span>;
  };

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">My Projects</h1>
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {orders.map(order => (
          <Link to={`/orders/${order._id}`} key={order._id} className="block hover:bg-slate-50 border-b last:border-0 border-slate-100 transition p-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-semibold text-lg text-slate-800">{order.title}</h3>
                <p className="text-sm text-slate-500">
                   With: <span className="font-medium text-indigo-600">{order.artist.username || order.customer.username}</span>
                </p>
              </div>
              <div className="flex items-center gap-4">
                 <span className="font-mono font-medium">${order.price}</span>
                 {getStatusBadge(order.status)}
                 <span className="text-slate-400 text-2xl">›</span>
              </div>
            </div>
          </Link>
        ))}
        {orders.length === 0 && <div className="p-10 text-center text-slate-500">No active projects.</div>}
      </div>
    </div>
  );
}