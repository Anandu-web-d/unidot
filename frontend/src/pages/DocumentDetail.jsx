import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { BACKEND_URL } from '../config/api';
import PdfChatSection from '../components/PdfChatSection';

const DocumentDetail = () => {
  const { id } = useParams();
  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [summarizing, setSummarizing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [citation, setCitation] = useState(null);
  const [explanation, setExplanation] = useState(null);
  const [explaining, setExplaining] = useState(false);
  const [activeTab, setActiveTab] = useState('preview'); // 'preview', 'chat', 'explain'

  useEffect(() => {
    fetchDocument();
  }, [id]);

  const fetchDocument = async () => {
    try {
      const response = await axios.get(`/api/documents/${id}`);
      setDocument(response.data.data);
      setSummary(response.data.data.summary);
    } catch (error) {
      console.error('Error fetching document:', error);
      toast.error('Failed to load document');
    } finally {
      setLoading(false);
    }
  };

  const handleSummarize = async () => {
    setSummarizing(true);
    try {
      const response = await axios.post(`/api/ai/summarize/${id}`);
      setSummary(response.data.data.summary);
      toast.success('Document summarized!');
    } catch (error) {
      console.error('Error summarizing:', error);
      toast.error('Failed to generate summary');
    } finally {
      setSummarizing(false);
    }
  };

  const handleGenerateCitation = async (style) => {
    try {
      const response = await axios.post('/api/ai/citation', {
        documentId: id,
        style,
      });
      setCitation(response.data.data);
      toast.success('Citation generated!');
    } catch (error) {
      console.error('Error generating citation:', error);
      toast.error('Failed to generate citation');
    }
  };

  const handleExplain = async (level = 'beginner') => {
    setExplaining(true);
    setActiveTab('explain');
    try {
      const response = await axios.post('/api/ai/explain', {
        documentId: id,
        level,
      });
      setExplanation(response.data.explanation);
      toast.success('Simplified explanation generated!');
    } catch (error) {
      console.error('Error explaining:', error);
      toast.error('Failed to generate explanation');
    } finally {
      setExplaining(false);
    }
  };

  const handleDownload = async () => {
    if (!document) return;
    
    try {
      setDownloading(true);
      
      // Use axios to get the file as a blob
      const response = await axios({
        url: `/api/documents/${document._id}/download`,
        method: 'POST',
        responseType: 'blob',
      });
      
      // Create a blob URL and trigger download
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = window.document.createElement('a');
      link.href = downloadUrl;
      link.download = document.fileName || `${document.title.replace(/\s+/g, '_')}.pdf`;
      window.document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);
      
      toast.success('Download started');
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Failed to download document');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <p className="text-gray-600">Document not found.</p>
          <Link
            to="/documents"
            className="mt-4 inline-block text-primary-600 hover:text-primary-700"
          >
            ← Back to Documents
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/documents"
        className="text-primary-600 hover:text-primary-700 mb-4 inline-block"
      >
        ← Back to Documents
      </Link>

      <div className="bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">{document.title}</h1>

        <div className="mb-6 space-y-2">
          {document.author && (
            <p className="text-gray-700">
              <span className="font-semibold">Author:</span> {document.author}
            </p>
          )}
          {document.category && (
            <p className="text-gray-700">
              <span className="font-semibold">Category:</span> {document.category}
            </p>
          )}
          {document.tags && document.tags.length > 0 && (
            <div>
              <span className="font-semibold">Tags:</span>{' '}
              {document.tags.map((tag, idx) => (
                <span
                  key={idx}
                  className="ml-2 px-2 py-1 text-xs bg-gray-100 text-gray-800 rounded"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
          <p className="text-sm text-gray-500">
            {document.viewCount || 0} views • Uploaded{' '}
            {new Date(document.createdAt).toLocaleDateString()}
          </p>
        </div>

        {document.description && (
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Description
            </h2>
            <p className="text-gray-700">{document.description}</p>
          </div>
        )}

        <div className="mb-8 flex flex-wrap gap-3">
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-6 py-2.5 rounded-lg font-semibold shadow-sm transition-all disabled:opacity-75"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
            {downloading ? 'Downloading...' : 'Download Full PDF'}
          </button>
          
          <button
            onClick={() => setActiveTab('chat')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-semibold shadow-sm transition-all ${
              activeTab === 'chat' 
                ? 'bg-blue-600 text-white' 
                : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>
            Chat with document
          </button>

          <button
            onClick={() => handleExplain('beginner')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-semibold shadow-sm transition-all ${
              activeTab === 'explain' 
                ? 'bg-amber-600 text-white' 
                : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
            Explain Like I'm 5
          </button>
        </div>

        {/* AI Features Tabs */}
        <div className="mt-12 border-t border-gray-100 pt-8">
          <div className="flex border-b border-gray-100 mb-8 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab('preview')}
              className={`tab-button-premium ${activeTab === 'preview' ? 'active' : 'text-gray-400 hover:text-gray-600'}`}
            >
              🧠 Smart Preview
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`tab-button-premium ${activeTab === 'chat' ? 'active' : 'text-gray-400 hover:text-gray-600'}`}
            >
              💬 AI Brain Chat
            </button>
            <button
              onClick={() => setActiveTab('explain')}
              className={`tab-button-premium ${activeTab === 'explain' ? 'active' : 'text-gray-400 hover:text-gray-600'}`}
            >
              💡 Simple Explain
            </button>
          </div>

          {activeTab === 'preview' && (
            <div className="space-y-8 animate-fade-in">
              <div className="ai-card-premium">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold flex items-center gap-3">
                    <span className="p-2 bg-blue-50 rounded-lg">🧬</span>
                    AI Abstract Preview
                  </h3>
                  {document.status === 'processed' ? (
                    <span className="badge-new animate-pulse">Processing...</span>
                  ) : (
                    <span className="ai-badge">AI Verified</span>
                  )}
                </div>

                {document.abstract ? (
                  <div className="space-y-6">
                    <div className="p-6 bg-white/50 rounded-xl border border-blue-50 italic text-gray-700 leading-relaxed relative quote-bg">
                      {document.abstract}
                    </div>
                    
                    {document.summary && (
                      <div className="space-y-4">
                        <h4 className="text-sm font-bold text-blue-600 uppercase tracking-tighter">Core Introduction</h4>
                        <p className="text-gray-600 leading-relaxed whitespace-pre-wrap">{document.summary}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-500">AI content extraction is still pending or not available for this document.</p>
                  </div>
                )}

                {document.keywords && document.keywords.length > 0 && (
                  <div className="mt-8 pt-8 border-t border-blue-50/50">
                    <div className="flex flex-wrap gap-2">
                      {document.keywords.map((keyword, idx) => (
                        <span key={idx} className="badge-outline">#{keyword}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="animate-fadeIn">
              <PdfChatSection documentId={id} documentTitle={document.title} />
            </div>
          )}

          {activeTab === 'explain' && (
            <div className="animate-fadeIn">
              {explaining ? (
                <div className="flex flex-col items-center justify-center py-12 bg-amber-50 rounded-2xl border border-amber-100">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-amber-600 mb-4"></div>
                  <p className="text-amber-800 font-medium">Simplifying for you...</p>
                </div>
              ) : explanation ? (
                <div className="bg-amber-50 rounded-2xl p-8 border border-amber-100 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <svg className="w-16 h-16 text-amber-900" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
                  </div>
                  <h3 className="text-xl font-bold text-amber-900 mb-4">Simple Explanation</h3>
                  <div className="prose prose-amber max-w-none">
                    <p className="text-amber-900 leading-relaxed text-lg whitespace-pre-wrap">{explanation}</p>
                  </div>
                  <div className="mt-6 flex gap-3">
                    <button className="text-xs font-bold text-amber-700 hover:text-amber-900 uppercase tracking-widest bg-white/50 px-3 py-1 rounded">Save to Notes</button>
                    <button className="text-xs font-bold text-amber-700 hover:text-amber-900 uppercase tracking-widest bg-white/50 px-3 py-1 rounded">Share Summary</button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <button
                    onClick={() => handleExplain('beginner')}
                    className="bg-amber-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-amber-700 transition-all shadow-md"
                  >
                    Generate Simple Explanation
                  </button>
                  <p className="text-gray-500 mt-4 text-sm">Perfect for a quick overview in easy-to-understand language.</p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">
            Generate Citation
          </h2>
          <div className="flex gap-2">
            {['APA', 'MLA', 'Chicago'].map((style) => (
              <button
                key={style}
                onClick={() => handleGenerateCitation(style)}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                {style}
              </button>
            ))}
          </div>
          {citation && (
            <div className="mt-4 bg-gray-50 rounded-lg p-4">
              <p className="text-sm font-semibold text-gray-700 mb-2">
                {citation.style} Citation:
              </p>
              <p className="text-gray-700">{citation.citation}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DocumentDetail;

