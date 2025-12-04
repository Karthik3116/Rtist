import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ArtistProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [artist, setArtist] = useState(null);
  const [posts, setPosts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [activeTab, setActiveTab] = useState('portfolio'); 
  const [showHireModal, setShowHireModal] = useState(false);
  const [hireForm, setHireForm] = useState({ title: '', description: '' });
  const [loading, setLoading] = useState(true);

  // --- FIX: Robust Image URL Helper ---
  const getImageUrl = (path) => {
    if (!path) return `https://ui-avatars.com/api/?name=${artist?.username || 'Artist'}&background=random`;
    if (path.startsWith('http')) return path;

    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
    const SERVER_URL = API_URL.replace('/api', '');
    
    return `${SERVER_URL}${path}`;
  };
  // ------------------------------------

  useEffect(() => {
    async function loadData() {
        try {
            const [uRes, pRes, rRes] = await Promise.all([
                api.get(`/users/${id}`),
                api.get(`/posts/artist/${id}`),
                api.get(`/reviews/artist/${id}`)
            ]);
            setArtist(uRes.data);
            setPosts(pRes.data);
            setReviews(rRes.data);
        } catch(e) { 
            console.error(e); 
        } finally {
            setLoading(false);
        }
    }
    loadData();
  }, [id]);

  const handleHireSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/orders', {
        artistId: id,
        title: hireForm.title,
        description: hireForm.description,
        price: artist.pricePerArt
      });
      setShowHireModal(false);
      navigate(`/orders/${res.data._id}`);
    } catch (e) {
      alert('Failed to start order. Please try again.');
    }
  };

  if (loading) return (
    <div className="flex justify-center items-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
    </div>
  );

  if (!artist) return <div className="text-center mt-10">Artist not found.</div>;

  return (
    <div className="max-w-6xl mx-auto px-4 pb-10">
       
       {/* 1. MAIN PROFILE CARD */}
       <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden mb-8">
         <div className="h-32 bg-gradient-to-r from-indigo-500 to-purple-600"></div>
         
         <div className="px-8 pb-8">
             <div className="flex flex-col md:flex-row gap-6 items-start -mt-12">
                
                {/* --- UPDATED IMAGE SOURCE --- */}
                <img 
                   src={getImageUrl(artist.avatarUrl)} 
                   className="w-32 h-32 rounded-full object-cover border-4 border-white shadow-md bg-white"
                   alt={artist.username}
                   onError={(e) => {
                       e.target.onerror = null;
                       e.target.src = `https://ui-avatars.com/api/?name=${artist.username}&background=random`;
                   }}
                />
                {/* ---------------------------- */}
                
                <div className="flex-1 pt-2 md:pt-14">
                   <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div>
                          <h1 className="text-3xl font-bold text-slate-800">{artist.fullName}</h1>
                          <p className="text-indigo-600 font-medium text-lg">@{artist.username}</p>
                      </div>
                      
                      {user && user.role === 'customer' && (
                        <button 
                          onClick={() => setShowHireModal(true)}
                          className="bg-slate-900 text-white px-8 py-3 rounded-xl hover:bg-slate-800 transition shadow-lg shadow-slate-200 font-semibold flex items-center gap-2"
                        >
                          <span>Hire Me</span>
                        </button>
                      )}
                   </div>

                   <p className="mt-4 text-slate-600 leading-relaxed max-w-3xl">
                     {artist.bio || "This artist hasn't written a bio yet."}
                   </p>

                   <div className="mt-6 flex flex-wrap gap-3">
                      <div className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg flex items-center gap-2 text-sm font-medium text-slate-700">
                        <span className="text-lg">💵</span> 
                        <span>Starts at <span className="font-bold text-slate-900">${artist.pricePerArt || 0}</span></span>
                      </div>
                      <div className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg flex items-center gap-2 text-sm font-medium text-slate-700">
                        <span className="text-lg">⭐</span> 
                        <span>
                            <span className="font-bold text-slate-900">{artist.avgRating || 'New'}</span> 
                            {artist.totalReviews > 0 && <span className="text-slate-500 font-normal"> ({artist.totalReviews} Reviews)</span>}
                        </span>
                      </div>
                      <div className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg flex items-center gap-2 text-sm font-medium text-slate-700">
                         <span className="text-lg">⏱️</span>
                         <span>~{artist.avgCompletionDays || 3} Days delivery</span>
                      </div>
                   </div>
                </div>
             </div>
         </div>
       </div>

       {/* TABS */}
       <div className="flex gap-8 border-b border-slate-200 mb-6">
         <button 
           onClick={() => setActiveTab('portfolio')}
           className={`pb-3 font-semibold text-lg transition ${activeTab==='portfolio' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}
         >
           Portfolio <span className="text-sm bg-slate-100 px-2 py-0.5 rounded-full ml-1 text-slate-600">{posts.length}</span>
         </button>
         <button 
           onClick={() => setActiveTab('reviews')}
           className={`pb-3 font-semibold text-lg transition ${activeTab==='reviews' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}
         >
           Testimonials <span className="text-sm bg-slate-100 px-2 py-0.5 rounded-full ml-1 text-slate-600">{reviews.length}</span>
         </button>
       </div>

       {/* 2. PORTFOLIO GRID */}
       {activeTab === 'portfolio' && (
           <>
              {posts.length === 0 ? (
                 <div className="bg-slate-50 rounded-xl p-12 text-center border-2 border-dashed border-slate-200">
                    <p className="text-slate-400 font-medium">No work uploaded yet.</p>
                 </div>
              ) : (
                 <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4">
                    {posts.map(p => (
                       <div key={p._id} className="break-inside-avoid relative group rounded-xl overflow-hidden bg-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
                          <img 
                            src={getImageUrl(p.mediaUrl)} 
                            className="w-full h-auto object-cover"
                            alt="Portfolio item"
                            onError={(e) => {e.target.src = 'https://via.placeholder.com/400?text=Image+Error'}}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
                             <p className="text-white font-medium">{p.caption || 'Untitled'}</p>
                          </div>
                       </div>
                    ))}
                 </div>
              )}
           </>
       )}

       {/* 3. TESTIMONIALS LIST */}
       {activeTab === 'reviews' && (
           <div className="space-y-4 max-w-3xl">
              {reviews.length === 0 ? (
                 <div className="p-8 text-center text-slate-500 bg-slate-50 rounded-xl">No reviews yet.</div>
              ) : (
                 reviews.map(review => (
                   <div key={review._id} className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm">
                      <div className="flex justify-between items-start mb-2">
                         <div className="flex items-center gap-3">
                            <img 
                               src={getImageUrl(review.customer.avatarUrl)} 
                               className="w-10 h-10 rounded-full bg-slate-200"
                               alt="Reviewer"
                               onError={(e) => {
                                   e.target.onerror = null;
                                   e.target.src = `https://ui-avatars.com/api/?name=${review.customer.username}&background=random`;
                               }}
                            />
                            <div>
                               <h4 className="font-bold text-slate-800 text-sm">{review.customer.username}</h4>
                               <p className="text-xs text-slate-400">{new Date(review.createdAt).toLocaleDateString()}</p>
                            </div>
                         </div>
                         <div className="text-yellow-400 font-bold">
                           {'★'.repeat(review.rating)}{'☆'.repeat(5-review.rating)}
                         </div>
                      </div>
                      <p className="text-slate-600 pl-13 text-sm leading-relaxed">
                        "{review.comment}"
                      </p>
                   </div>
                 ))
              )}
           </div>
       )}

       {/* HIRE MODAL */}
       {showHireModal && (
         <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowHireModal(false)}></div>
           <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg relative z-10 overflow-hidden animate-in fade-in zoom-in duration-200">
             <div className="bg-indigo-600 p-6 text-white">
               <h2 className="text-xl font-bold">Hire {artist.fullName}</h2>
             </div>
             <form onSubmit={handleHireSubmit} className="p-6 space-y-4">
               <div>
                 <label className="block text-sm font-semibold text-slate-700 mb-2">Project Title</label>
                 <input required className="w-full border border-slate-300 rounded-lg px-4 py-2 outline-none" value={hireForm.title} onChange={e => setHireForm({...hireForm, title: e.target.value})} placeholder="e.g., Logo Design" />
               </div>
               <div>
                 <label className="block text-sm font-semibold text-slate-700 mb-2">Description</label>
                 <textarea required rows="4" className="w-full border border-slate-300 rounded-lg px-4 py-2 outline-none" value={hireForm.description} onChange={e => setHireForm({...hireForm, description: e.target.value})} placeholder="Describe requirements..." />
               </div>
               <div className="flex justify-end gap-3 pt-2">
                 <button type="button" onClick={() => setShowHireModal(false)} className="px-5 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
                 <button type="submit" className="px-6 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700">Start Project</button>
               </div>
             </form>
           </div>
         </div>
       )}
    </div>
  );
}