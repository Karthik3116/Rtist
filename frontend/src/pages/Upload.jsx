import React, { useState } from 'react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';

export default function Upload() {
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      setPreview(URL.createObjectURL(selected));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return alert('Please select an image');
    
    setLoading(true);
    const fd = new FormData();
    fd.append('caption', caption);
    fd.append('media', file);

    try {
      await api.post('/posts', fd, { 
        headers: { 'Content-Type': 'multipart/form-data' } 
      });
      alert('Work uploaded successfully!');
      navigate(`/`);
    } catch (err) {
      alert('Upload failed');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold text-slate-800 mb-6">Upload New Work</h1>
      
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Image Preview / Input */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Artwork Image</label>
            <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:bg-slate-50 transition cursor-pointer relative">
              <input 
                type="file" 
                onChange={handleFileChange} 
                accept="image/*"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              {preview ? (
                <img src={preview} alt="Preview" className="max-h-64 mx-auto rounded shadow-sm" />
              ) : (
                <div className="text-slate-500 py-8">
                  <svg className="mx-auto h-12 w-12 text-slate-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                    <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <p className="mt-1">Click or drag to upload image</p>
                </div>
              )}
            </div>
          </div>

          {/* Caption */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Caption / Description</label>
            <textarea 
              value={caption} 
              onChange={e => setCaption(e.target.value)} 
              rows="3"
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
              placeholder="Tell us about this piece..."
            ></textarea>
          </div>

          <button 
            disabled={loading}
            className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition font-medium shadow-md disabled:opacity-50"
          >
            {loading ? 'Uploading...' : 'Publish Artwork'}
          </button>
        </form>
      </div>
    </div>
  );
}