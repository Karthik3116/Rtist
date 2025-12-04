// frontend/src/components/ChatPanel.jsx
import React, { useEffect, useRef, useState } from 'react';
import io from 'socket.io-client';
import api from '../services/api';

export default function ChatPanel({ otherUserId }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const socketRef = useRef(null);
  const me = localStorage.getItem('rt_user') ? JSON.parse(localStorage.getItem('rt_user')) : null;

  useEffect(() => {
    async function load() {
      if (!me) return;
      const res = await api.get(`/chat/with/${otherUserId}`);
      setMessages(res.data || []);
    }
    load();

    socketRef.current = io(import.meta.env.VITE_API_WS || 'http://localhost:4000');
    if (me) socketRef.current.emit('join', { userId: me.id });

    socketRef.current.on('new_message', (msg) => {
      if ((msg.from === me?.id && msg.to === otherUserId) || (msg.from === otherUserId && msg.to === me?.id)) {
        setMessages(prev => [...prev, msg]);
      }
    });

    return () => socketRef.current.disconnect();
  }, [otherUserId]);

  const send = () => {
    if (!me) return alert('Login first');
    socketRef.current.emit('private_message', { from: me.id, to: otherUserId, text });
    setText('');
  };

  return (
    <div className="bg-white p-3 rounded shadow">
      <div className="h-64 overflow-auto mb-2">
        {messages.map(m => (
          <div key={m._id} className={`p-2 my-1 ${m.from === me?.id ? 'text-right' : 'text-left'}`}>
            <div className="inline-block bg-gray-100 p-2 rounded">{m.text}</div>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input value={text} onChange={e=>setText(e.target.value)} className="flex-1" />
        <button onClick={send} className="bg-indigo-600 text-white px-3 py-1 rounded">Send</button>
      </div>
    </div>
  );
}
