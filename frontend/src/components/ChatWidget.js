import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

function ChatWidget({ user, socket }) {
  const [isOpen, setIsOpen] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (user && isOpen) {
      fetchConversations();
    }
  }, [user, isOpen]);

  useEffect(() => {
    if (socket) {
      socket.on("new_message", (message) => {
        if (activeConversation && (message.conversation === activeConversation._id)) {
          setMessages(prev => [...prev, message]);
        }
        // Refresh conversation list to show last message
        fetchConversations();
      });
    }
  }, [socket, activeConversation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchConversations = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/messages/conversations", {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setConversations(res.data);
    } catch (err) {
      console.error("Error fetching conversations:", err);
    }
  };

  const fetchMessages = async (convId) => {
    try {
      const res = await axios.get(`http://localhost:5000/api/messages/${convId}`, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setMessages(res.data);
    } catch (err) {
      console.error("Error fetching messages:", err);
    }
  };

  const handleSelectConversation = (conv) => {
    setActiveConversation(conv);
    fetchMessages(conv._id);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeConversation) return;

    const recipientId = activeConversation.participants.find(p => p._id !== user._id)._id;

    try {
      const res = await axios.post("http://localhost:5000/api/messages", {
        recipientId,
        content: newMessage
      }, {
        headers: { Authorization: `Bearer ${user.token}` }
      });

      setMessages([...messages, res.data]);
      setNewMessage("");
      fetchConversations();
    } catch (err) {
      console.error("Error sending message:", err);
    }
  };

  return (
    <div className="chat-widget-floating">
      {!isOpen && (
        <div className="chat-btn" onClick={() => setIsOpen(true)}>
          💬
        </div>
      )}

      {isOpen && (
        <div className="card chat-window" style={{ width: '350px', height: '500px', display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden' }}>
          <div className="notification-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{activeConversation ? `Chat with ${activeConversation.participants.find(p => p._id !== user._id).name}` : "Messages"}</span>
            <button className="modal-close" style={{ position: 'static' }} onClick={() => { setIsOpen(false); setActiveConversation(null); }}>×</button>
          </div>

          <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
            {!activeConversation ? (
              <div className="conversation-list" style={{ width: '100%', overflowY: 'auto' }}>
                {conversations.length === 0 ? (
                  <div className="notification-empty">No conversations yet</div>
                ) : (
                  conversations.map(conv => {
                    const otherUser = conv.participants.find(p => p._id !== user._id);
                    return (
                      <div key={conv._id} className="notification-item" onClick={() => handleSelectConversation(conv)}>
                        <div style={{ fontWeight: 600 }}>{otherUser.name}</div>
                        <div className="notification-time">{conv.lastMessage?.content.substring(0, 30)}...</div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                <div style={{ flex: 1, padding: '1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <button 
                   className="btn btn-outline btn-sm mb-sm" 
                   onClick={() => setActiveConversation(null)}
                   style={{ justifySelf: 'flex-start', alignSelf: 'flex-start', fontSize: '10px' }}
                  >
                    ← Back
                  </button>
                  {messages.map(msg => (
                    <div key={msg._id} className={`message-bubble ${msg.sender === user._id ? 'sent' : 'received'}`} 
                      style={{ 
                        alignSelf: msg.sender === user._id ? 'flex-end' : 'flex-start',
                        background: msg.sender === user._id ? 'var(--color-primary)' : 'rgba(255,255,255,0.05)',
                        color: msg.sender === user._id ? 'var(--color-secondary)' : 'var(--color-text-main)',
                        padding: '8px 12px',
                        borderRadius: '12px',
                        maxWidth: '80%',
                        fontSize: '13px'
                      }}>
                      {msg.content}
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
                <form onSubmit={handleSendMessage} style={{ padding: '0.75rem', borderTop: '1px solid var(--color-border)', display: 'flex', gap: '0.5rem' }}>
                  <input 
                    className="input-control" 
                    placeholder="Type a message..." 
                    value={newMessage} 
                    onChange={(e) => setNewMessage(e.target.value)}
                    style={{ padding: '8px 12px', fontSize: '13px' }}
                  />
                  <button type="submit" className="btn btn-primary btn-sm">send</button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ChatWidget;
