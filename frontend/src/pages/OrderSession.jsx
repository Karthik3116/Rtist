import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import api from '../services/api';
import io from 'socket.io-client';
import { useAuth } from '../context/AuthContext';

export default function OrderSession() {
  const { id } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  
  // Review Modal State
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  
  const socketRef = useRef(null);
  const scrollRef = useRef(null);

  const getSafeId = (obj) => {
    if (!obj) return null;
    if (typeof obj === 'string') return obj;
    return obj._id || obj.id || null;
  };

  useEffect(() => {
    async function load() {
      try {
        const oRes = await api.get(`/orders/${id}`);
        setOrder(oRes.data);
        const mRes = await api.get(`/chat/order/${id}`);
        setMessages(mRes.data);
      } catch (e) { console.error(e); }
    }
    load();
  }, [id]);

  useEffect(() => {
    socketRef.current = io(import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:4000');
    socketRef.current.emit('join_order', id);

    socketRef.current.on('receive_order_message', (msg) => {
      setMessages(prev => {
        if (prev.some(m => getSafeId(m) === getSafeId(msg))) return prev;
        return [...prev, msg];
      });
    });

    socketRef.current.on('status_change', (updatedOrder) => {
      setOrder(prev => ({ ...prev, status: updatedOrder.status }));
    });

    return () => socketRef.current.disconnect();
  }, [id]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, order]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    
    if (!order || !order.customer || !order.artist) return;
    const myId = getSafeId(user);
    const custId = getSafeId(order.customer);
    const artId = getSafeId(order.artist);
    const recipientId = String(myId) === String(custId) ? artId : custId;

    try {
      await api.post('/chat/send', {
        orderId: id,
        to: recipientId,
        text: inputText
      });
      setInputText('');
    } catch (e) { console.error(e); }
  };

  const updateStatus = async (newStatus) => {
    if (!window.confirm(`Mark project as ${newStatus}?`)) return;
    try {
      const res = await api.put(`/orders/${id}/status`, { status: newStatus });
      setOrder(res.data);
      socketRef.current.emit('update_status', { orderId: id, status: newStatus });
    } catch (e) {
      alert(e.response?.data?.error || 'Update failed');
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setReviewSubmitting(true);
    try {
      await api.post('/reviews', {
        orderId: order._id,
        rating,
        comment: reviewComment
      });
      alert('Review submitted! Thank you.');
      setShowReviewModal(false);
      // Reload order to see review status updated (optional, or manually set order.review)
      setOrder({ ...order, review: 'reviewed' }); 
    } catch (e) {
      alert(e.response?.data?.error || 'Failed to submit review');
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (!order) return <div className="p-10 text-center">Loading Session...</div>;

  const myId = getSafeId(user);
  const artistId = getSafeId(order.artist);
  const customerId = getSafeId(order.customer);

  const isArtist = Boolean(myId && artistId && String(myId) === String(artistId));
  const isCustomer = Boolean(myId && customerId && String(myId) === String(customerId));
  const isPending = order.status === 'pending';

  return (
    <div className="h-[calc(100vh-5rem)] flex flex-col md:flex-row gap-6 max-w-7xl mx-auto relative">
      
      {/* LEFT PANEL */}
      <div className="md:w-1/3 bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-full overflow-y-auto flex flex-col">
        <h1 className="text-2xl font-bold text-slate-800 mb-1">{order.title}</h1>
        <p className="text-slate-500 text-sm mb-4">Order #{order._id.slice(-6)}</p>
        
        <div className="mb-6 p-4 bg-slate-50 rounded-lg text-center">
          <h3 className="text-xs font-bold uppercase text-slate-400 mb-2">Current Status</h3>
          <div className={`py-2 rounded font-bold uppercase tracking-wide ${
             order.status === 'completed' ? 'bg-green-100 text-green-700' : 
             order.status === 'in_progress' ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700'
          }`}>
            {order.status.replace('_', ' ')}
          </div>
        </div>

        <div className="mb-6">
          <h3 className="font-semibold mb-2">Description</h3>
          <p className="text-slate-600 text-sm leading-relaxed">{order.description || "No description."}</p>
        </div>

        <div className="mb-6 border-t pt-4">
          <h3 className="font-semibold mb-2">Price</h3>
          <p className="text-2xl font-mono text-slate-800">${order.price}</p>
        </div>

        {/* REVIEW BUTTON (If completed and Customer) */}
        {order.status === 'completed' && isCustomer && !order.review && (
           <div className="mb-4 p-4 bg-indigo-50 border border-indigo-100 rounded-lg">
              <p className="text-sm text-indigo-800 mb-2 font-medium">How was your experience?</p>
              <button 
                onClick={() => setShowReviewModal(true)}
                className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition shadow-sm"
              >
                ★ Leave a Review
              </button>
           </div>
        )}

        {order.review && (
           <div className="mb-4 p-3 bg-gray-50 border border-gray-100 rounded-lg text-center text-gray-500 text-sm">
              ✓ Review Submitted
           </div>
        )}

        <div className="mt-auto space-y-2">
          {isArtist && isPending && (
            <button 
              onClick={() => updateStatus('in_progress')} 
              className="w-full bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 font-bold shadow-md shadow-indigo-200 animate-pulse"
            >
              Accept Order & Start Chat
            </button>
          )}
          {isArtist && order.status === 'in_progress' && (
            <button onClick={() => updateStatus('delivered')} className="w-full bg-purple-600 text-white py-2 rounded hover:bg-purple-700">Deliver Work</button>
          )}
          {isCustomer && (order.status === 'delivered' || order.status === 'in_progress') && (
            <button onClick={() => updateStatus('completed')} className="w-full bg-green-600 text-white py-2 rounded hover:bg-green-700 shadow-lg shadow-green-100">
              Mark as Completed
            </button>
          )}
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="md:w-2/3 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col overflow-hidden relative">
        {isPending ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50">
            {isArtist ? (
              <div className="max-w-md animate-in fade-in zoom-in duration-300">
                <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">📩</div>
                <h2 className="text-xl font-bold text-slate-800 mb-2">New Job Request</h2>
                <button onClick={() => updateStatus('in_progress')} className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 shadow-lg">
                  Accept & Start Session
                </button>
              </div>
            ) : (
              <div className="max-w-md">
                <div className="w-16 h-16 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">⏳</div>
                <h2 className="text-xl font-bold text-slate-800 mb-2">Request Sent</h2>
                <p className="text-slate-500">Waiting for artist...</p>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="p-4 border-b bg-slate-50 font-semibold text-slate-700 flex justify-between items-center">
              <span>Workspace Chat</span>
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${order.status==='completed'?'bg-gray-400':'bg-green-500 animate-pulse'}`}></span>
                <span className="text-xs text-slate-400 font-normal">{order.status==='completed'?'Archived':'Live Session'}</span>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
              {messages.map((m, i) => {
                const isMe = getSafeId(m.from) === myId;
                return (
                  <div key={i} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] rounded-xl px-4 py-2 text-sm shadow-sm ${isMe ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-white border text-slate-700 rounded-bl-none'}`}>
                      {!isMe && <div className="text-xs opacity-50 mb-1 font-bold">{m.from.username}</div>}
                      {m.text}
                    </div>
                  </div>
                );
              })}
              <div ref={scrollRef}></div>
            </div>
            {order.status !== 'completed' && order.status !== 'cancelled' ? (
              <form onSubmit={sendMessage} className="p-4 border-t bg-white flex gap-2">
                <input value={inputText} onChange={e => setInputText(e.target.value)} placeholder="Type message..." className="flex-1 border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none" />
                <button type="submit" className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-indigo-700 transition">Send</button>
              </form>
            ) : (
              <div className="p-4 text-center text-slate-400 text-sm bg-slate-50 border-t">Session closed.</div>
            )}
          </>
        )}
      </div>

      {/* REVIEW MODAL */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowReviewModal(false)}></div>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md relative z-10 p-6 animate-in zoom-in duration-200">
            <h2 className="text-xl font-bold text-slate-800 text-center mb-4">Rate your Experience</h2>
            <form onSubmit={submitReview} className="space-y-4">
              <div className="flex justify-center gap-2 mb-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} type="button" onClick={() => setRating(star)} className="text-4xl transition hover:scale-110 focus:outline-none">
                    {star <= rating ? '★' : '☆'}
                  </button>
                ))}
              </div>
              <style>{`button { color: #fbbf24; }`}</style>
              <textarea 
                required 
                rows="4" 
                className="w-full border border-slate-300 rounded-lg p-3 focus:ring-2 focus:ring-indigo-500 outline-none"
                placeholder="Write a review about the artist..."
                value={reviewComment}
                onChange={e => setReviewComment(e.target.value)}
              ></textarea>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowReviewModal(false)} className="flex-1 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-lg">Cancel</button>
                <button type="submit" disabled={reviewSubmitting} className="flex-1 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 shadow-md">
                  {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}