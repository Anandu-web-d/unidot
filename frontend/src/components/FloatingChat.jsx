import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const FloatingChat = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const endOfMessagesRef = useRef(null);
  const { user } = useAuth();
  
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([{ role: 'system', content: 'Hello! I am your IntelliLib Assistant. How can I help you today?' }]);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleOpenChat = (e) => {
      setIsOpen(true);
      if (e.detail?.query) {
        setInput(e.detail.query);
      }
    };
    window.addEventListener('open-ai-chat', handleOpenChat);
    return () => window.removeEventListener('open-ai-chat', handleOpenChat);
  }, []);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = input.trim();
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await axios.post('/api/ai/chat', { 
        message: userMsg,
        context: "User is chatting via the Floating Assistant."
      });
      
      setMessages(prev => [...prev, { 
        role: 'system', 
        content: response.data.response || response.data.message,
        documentIds: response.data.documentIds || []
      }]);
    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, { role: 'system', content: 'Sorry, I encountered an error connecting to the AI service.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 h-14 w-14 bg-primary text-white rounded-full shadow-lg flex items-center justify-center hover:bg-primary-dark transition-all z-50 focus:outline-none"
        style={{ backgroundColor: 'var(--accent-primary)', color: '#fff' }}
      >
        {isOpen ? (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
        )}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 w-80 md:w-96 h-[500px] bg-bg-card border border-border-primary rounded-lg shadow-2xl flex flex-col z-50 overflow-hidden transform transition-all duration-300">
          <div className="bg-bg-tertiary border-b border-border-primary p-4 flex justify-between items-center">
            <h3 className="font-semibold text-primary">IntelliLib AI Assistant</h3>
            <button onClick={() => setIsOpen(false)} className="text-muted hover:text-primary">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div 
                  className={`max-w-[80%] p-3 rounded-lg ${
                    msg.role === 'user' 
                      ? 'text-white rounded-br-none' 
                      : 'bg-bg-tertiary text-primary border border-border-primary rounded-bl-none'
                  }`}
                  style={msg.role === 'user' ? { backgroundColor: 'var(--accent-primary)' } : {}}
                >
                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                </div>
                {msg.documentIds && msg.documentIds.length > 0 && (
                  <div className="mt-2 space-y-2 w-full pr-12">
                    <p className="text-xs text-muted font-semibold">📚 Relevant Documents:</p>
                    {msg.documentIds.slice(0, 3).map((docId) => (
                      <Link 
                        key={docId} 
                        to={`/articles/${docId}`}
                        className="block p-2 text-xs bg-bg-hover border border-border-accent rounded hover:bg-bg-tertiary transition-colors text-primary"
                        onClick={() => setIsOpen(false)}
                      >
                        📄 View Document {docId.substring(0,8)}...
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {isLoading && (
              <div className="flex items-start">
                <div className="bg-bg-tertiary text-primary border border-border-primary p-3 rounded-lg rounded-bl-none">
                  <span className="flex items-center space-x-1">
                    <span className="animate-bounce inline-block w-1.5 h-1.5 bg-muted rounded-full"></span>
                    <span className="animate-bounce inline-block w-1.5 h-1.5 bg-muted rounded-full" style={{ animationDelay: '0.2s' }}></span>
                    <span className="animate-bounce inline-block w-1.5 h-1.5 bg-muted rounded-full" style={{ animationDelay: '0.4s' }}></span>
                  </span>
                </div>
              </div>
            )}
            <div ref={endOfMessagesRef} />
          </div>

          <form onSubmit={handleSend} className="p-3 border-t border-border-primary bg-bg-card flex">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything..."
              className="flex-1 px-3 py-2 bg-bg-tertiary border border-border-primary rounded-l-md text-sm text-primary focus:outline-none focus:border-accent-primary"
            />
            <button 
              type="submit" 
              disabled={isLoading || !input.trim()}
              className="px-4 py-2 text-white rounded-r-md disabled:opacity-50 flex items-center justify-center transition-colors"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default FloatingChat;
