import React, { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';

// Change to your backend URL if needed
const SOCKET_SERVER_URL = 'http://localhost:5000';

const socket = io(SOCKET_SERVER_URL, { autoConnect: true });

function Chat() {
  const [username, setUsername] = useState('');
  const [connected, setConnected] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // socket connects automatically
    socket.on('connect', () => {
      console.log('Connected to socket server', socket.id);
      setConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('Disconnected');
      setConnected(false);
    });

    socket.on('chatHistory', (history) => {
      setMessages(history || []);
      scrollToBottom();
    });

    socket.on('receiveMessage', (msg) => {
      setMessages(prev => [...prev, msg]);
      scrollToBottom();
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('chatHistory');
      socket.off('receiveMessage');
      // do not disconnect socket to reuse across components unless you want to
    };
  }, []);

  const sendMessage = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    const user = username.trim() || 'Anonymous';
    const payload = { username: user, message: trimmed };
    socket.emit('sendMessage', payload);
    setInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') sendMessage();
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }, 50);
  };

  return (
    <div className="chat-wrapper">
      <div className="chat-panel">
        <div className="chat-top">
          <div>
            <strong>Username:</strong>{' '}
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your name"
              className="username-input"
            />
          </div>
          <div className={`status ${connected ? 'online' : 'offline'}`}>
            {connected ? 'Online' : 'Offline'}
          </div>
        </div>

        <div className="messages" id="messages">
          {messages.map((m) => (
            <div key={m._id || `${m.username}-${m.timestamp}`} className="message">
              <div className="message-header">
                <span className="message-user">{m.username}</span>
                <span className="message-time">{new Date(m.timestamp).toLocaleTimeString()}</span>
              </div>
              <div className="message-body">{m.message}</div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="chat-input">
          <input
            placeholder="Type a message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button onClick={sendMessage}>Send</button>
        </div>
      </div>
    </div>
  );
}

export default Chat;
