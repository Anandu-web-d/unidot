import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

const PdfChatSection = ({ documentId, documentTitle }) => {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hello! I'm your AI assistant for **${documentTitle}**. Ask me anything about this document!`,
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchHistory = async () => {
    try {
      const response = await axios.get('/api/ai/history');
      if (response.data.success && response.data.data.length > 0) {
        setMessages(response.data.data.map(m => ({
          role: m.role,
          content: m.content,
          timestamp: new Date(m.timestamp),
        })));
      }
    } catch (error) {
      console.error('Failed to fetch history:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = {
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await axios.post('/api/ai/chat', {
        message: input,
        documentId: documentId,
      });

      const assistantMessage = {
        role: 'assistant',
        content: response.data.data.response || response.data.data.message,
        timestamp: new Date(),
        sources: response.data.data.documentIds || [],
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage = error.response?.data?.message || 'Failed to get AI response';
      toast.error(errorMessage);
      
      // Add error message to chat for context
      setMessages((prev) => [...prev, {
        role: 'assistant',
        content: `Sorry, I encountered an error: ${errorMessage}. Please try again in a moment.`,
        timestamp: new Date(),
        isError: true
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[650px] bg-white border border-border-primary rounded-2xl shadow-lg overflow-hidden animate-fade-in">
      {/* Header */}
      <div className="bg-gradient-to-r from-accent-primary to-accent-secondary px-6 py-5 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="bg-white/10 p-2.5 rounded-xl backdrop-blur-sm">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
            </svg>
          </div>
          <div>
            <h3 className="text-white font-bold text-lg tracking-tight">AI Brain Assistant</h3>
            <p className="text-blue-100 text-[10px] font-medium uppercase tracking-widest opacity-80">Researching: {documentTitle}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse shadow-[0_0_8px_rgba(74,222,128,0.6)]"></span>
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-8 space-y-6 bg-gradient-to-b from-white to-sky-50">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-slide-up`}
            style={{ animationDelay: `${idx * 0.05}s` }}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-6 py-4 shadow-sm relative group ${
                msg.role === 'user'
                  ? 'bg-accent-primary text-white rounded-tr-none'
                  : 'bg-white text-text-primary border border-border-primary rounded-tl-none'
              }`}
            >
              <p className="text-[14px] leading-relaxed whitespace-pre-wrap font-medium">{msg.content}</p>
              <span
                className={`text-[9px] mt-2 block font-semibold uppercase tracking-wider ${
                  msg.role === 'user' ? 'text-blue-100' : 'text-text-dim'
                }`}
              >
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-none px-5 py-3 shadow-sm max-w-[85%]">
              <div className="flex gap-1.5 pt-1">
                <div className="w-2 h-2 bg-gray-300 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-300 rounded-full animate-bounce delay-75"></div>
                <div className="w-2 h-2 bg-gray-300 rounded-full animate-bounce delay-150"></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="p-6 border-t border-border-light bg-white">
        <form onSubmit={handleSendMessage} className="relative group">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about this document..."
            className="w-full pl-6 pr-14 py-4 bg-bg-primary border border-border-primary rounded-2xl text-sm focus:ring-4 focus:ring-accent-primary/10 focus:border-accent-primary transition-all font-medium text-text-primary placeholder:text-text-dim"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 bg-accent-primary text-white rounded-xl hover:bg-accent-hover disabled:bg-bg-tertiary disabled:text-text-dim transition-all shadow-md active:scale-95"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path>
            </svg>
          </button>
        </form>
        <p className="text-[10px] text-text-dim mt-4 text-center font-medium">
          🧠 AI assistant retrieves relevant chunks from this document to answer your questions.
        </p>
      </div>
    </div>
  );
};

export default PdfChatSection;
