import React from 'react';
import { Link } from 'react-router-dom';

export default function ArtistCard({ artist }) {
  
  // --- NEW: Helper to construct the full Backend URL ---
  const getImageUrl = (path) => {
    // 1. Fallback if no path
    if (!path) return `https://ui-avatars.com/api/?name=${artist.username}&background=random`;
    
    // 2. If it is already a full link (e.g. Google auth image), use it
    if (path.startsWith('http')) return path;

    // 3. Prepend Backend Server URL
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
    const SERVER_URL = API_URL.replace('/api', ''); // http://localhost:4000
    
    return `${SERVER_URL}${path}`;
  };
  // ----------------------------------------------------

  return (
    <Link to={`/artist/${artist._id}`} className="group bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-100 overflow-hidden flex flex-col h-full">
      <div className="h-48 overflow-hidden bg-slate-200">
        <img 
          src={getImageUrl(artist.avatarUrl)} 
          alt={artist.fullName} 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = `https://ui-avatars.com/api/?name=${artist.username}&background=random`;
          }}
        />
      </div>
      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-bold text-lg text-slate-800 mb-1">{artist.fullName}</h3>
        <p className="text-indigo-600 text-sm font-medium mb-2">@{artist.username}</p>
        
        <div className="mt-auto pt-3 border-t border-slate-100 flex justify-between items-center text-sm text-slate-500">
          <span>{artist.location?.area || 'Global'}</span>
          <span className="font-semibold text-slate-700">
            {artist.pricePerArt ? `From $${artist.pricePerArt}` : 'Custom Pricing'}
          </span>
        </div>
      </div>
    </Link>
  );
}