import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

const Documents = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState('semantic'); // 'semantic' or 'keyword'
  const [recommendations, setRecommendations] = useState([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  useEffect(() => {
    fetchDocuments();
    fetchRecommendations();
  }, []);

  const fetchRecommendations = async () => {
    setLoadingRecs(true);
    try {
      const response = await axios.get('/api/documents/recommendations');
      setRecommendations(response.data.data || []);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    } finally {
      setLoadingRecs(false);
    }
  };

  const fetchDocuments = async () => {
    try {
      const response = await axios.get('/api/documents');
      setDocuments(response.data.data || []);
    } catch (error) {
      console.error('Error fetching documents:', error);
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      fetchDocuments();
      return;
    }

    setLoading(true);
    try {
      if (searchType === 'semantic') {
        const response = await axios.post('/api/documents/search', {
          query: searchQuery,
        });
        setDocuments(response.data.data || []);
        if (response.data.fallback) {
          toast('Using keyword search fallback', { icon: 'ℹ️' });
        }
      } else {
        const response = await axios.get('/api/documents', {
          params: { search: searchQuery },
        });
        setDocuments(response.data.data || []);
      }
    } catch (error) {
      console.error('Search error:', error);
      toast.error('Search failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Document Library
        </h1>

        <form onSubmit={handleSearch} className="flex gap-4 mb-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search documents semantically..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <select
            value={searchType}
            onChange={(e) => setSearchType(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="semantic">Semantic Search</option>
            <option value="keyword">Keyword Search</option>
          </select>
          <button
            type="submit"
            className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2 rounded-md font-medium"
          >
            Search
          </button>
        </form>
      </div>

      {recommendations.length > 0 && !searchQuery && (
        <div className="mb-12 animate-fadeIn relative">
          <div className="flex items-center gap-3 mb-8">
            <div className="bg-gradient-to-br from-primary-500 to-primary-700 p-2.5 rounded-xl shadow-lg shadow-primary-200">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 leading-tight">Recommended for You</h2>
              <p className="text-sm text-gray-500 font-medium">AI-curated based on your interests</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {recommendations.slice(0, 4).map((doc) => (
              <Link
                key={doc._id}
                to={`/documents/${doc._id}`}
                className="group bg-white rounded-2xl shadow-sm border border-gray-100 p-5 hover:shadow-xl hover:shadow-primary-100/50 hover:border-primary-200 transition-all active:scale-95"
              >
                <div className="aspect-[4/3] bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl mb-4 flex items-center justify-center group-hover:from-primary-50 group-hover:to-white transition-all overflow-hidden border border-gray-100">
                   <div className="relative transform group-hover:scale-110 transition-transform duration-500">
                      <svg className="w-12 h-12 text-gray-200 group-hover:text-primary-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
                      </svg>
                      <div className="absolute inset-0 bg-primary-400 mix-blend-overlay opacity-0 group-hover:opacity-10 transition-opacity"></div>
                   </div>
                </div>
                <h3 className="font-bold text-gray-900 line-clamp-2 mb-1 group-hover:text-primary-600 transition-colors leading-snug">{doc.title}</h3>
                <p className="text-xs text-gray-500 mb-4 font-medium">{doc.author || 'Academic Resource'}</p>
                <div className="flex items-center justify-between mt-auto">
                  <span className="px-2.5 py-1 bg-primary-50 text-primary-700 text-[10px] font-bold rounded-lg uppercase tracking-wider">{doc.category || 'Library'}</span>
                  <div className="flex items-center gap-1">
                    <span className="flex h-2 w-2 rounded-full bg-primary-500 animate-pulse"></span>
                    <span className="text-[10px] text-primary-600 font-bold uppercase tracking-tight">Smart Suggest</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <div className="h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent mt-14 mb-10"></div>
        </div>
      )}

      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-1">
            {searchQuery ? `Search Results for "${searchQuery}"` : 'Exploring Library'}
          </h2>
          <p className="text-sm text-gray-500 font-medium">Discovering {documents.length} available resources</p>
        </div>
        <div className="hidden sm:flex items-center gap-2 bg-gray-50 px-4 py-2 rounded-xl border border-gray-100">
           <span className="w-2 h-2 bg-green-500 rounded-full"></span>
           <span className="text-xs text-gray-600 font-bold uppercase tracking-widest">{searchType} Active</span>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      ) : documents.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {documents.map((doc) => (
            <div
              key={doc._id}
              className="group bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl hover:shadow-primary-100/30 hover:border-primary-200 transition-all duration-300 flex flex-col h-full overflow-hidden"
            >
              {/* Card Header/Format */}
              <div className="h-2 bg-gradient-to-r from-primary-500 to-blue-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              
              <div className="p-6 flex flex-col h-full">
                <div className="flex justify-between items-start mb-4">
                  <span className="px-2.5 py-1 bg-primary-50 text-primary-700 text-[10px] font-bold rounded-lg uppercase tracking-wider">
                    {doc.category || 'General'}
                  </span>
                  <div className="flex gap-2">
                    <span className="text-[10px] text-gray-400 font-medium">👁 {doc.viewCount || 0}</span>
                    <span className="text-[10px] text-gray-400 font-medium">⬇ {doc.downloadCount || 0}</span>
                  </div>
                </div>

                <h3 className="text-xl font-bold text-gray-900 mb-2 leading-tight group-hover:text-primary-600 transition-colors">
                  <Link to={`/documents/${doc._id}`}>
                    {doc.title}
                  </Link>
                </h3>
                
                {doc.author && (
                  <p className="text-sm text-gray-500 mb-4 font-medium flex items-center gap-1.5">
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
                    {doc.author}
                  </p>
                )}
                
                <div className="mb-6 flex-grow">
                  {doc.abstract ? (
                    <div className="bg-gray-50/50 rounded-xl p-4 border border-dashed border-gray-200 group-hover:border-primary-200 group-hover:bg-primary-50/30 transition-all">
                      <p className="text-sm text-gray-600 line-clamp-3 leading-relaxed italic">
                        "{doc.abstract}"
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 line-clamp-3 leading-relaxed">
                      {doc.description || 'No detailed description available for this document.'}
                    </p>
                  )}
                </div>

                {/* AI Tags */}
                {doc.keywords && doc.keywords.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-6">
                    {doc.keywords.slice(0, 3).map((keyword, kidx) => (
                      <span key={kidx} className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter border border-gray-100 px-1.5 py-0.5 rounded italic">
                        #{keyword}
                      </span>
                    ))}
                  </div>
                )}
                
                <div className="mt-auto flex items-center justify-between gap-4 pt-4 border-t border-gray-50">
                  <Link
                    to={`/documents/${doc._id}`}
                    className="text-sm font-bold text-primary-600 hover:text-primary-700 flex items-center gap-1 group/btn"
                  >
                    Explore Document
                    <svg className="w-4 h-4 transform group-hover/btn:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6"></path></svg>
                  </Link>
                  
                  {doc.fileUrl && (
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        window.location.href = `/documents/${doc._id}`;
                      }}
                      className="p-2.5 bg-gray-50 text-gray-400 hover:bg-primary-50 hover:text-primary-600 rounded-xl transition-all"
                      title="Download PDF"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <p className="text-gray-600 text-lg">
            No documents found. {searchQuery && 'Try a different search query.'}
          </p>
        </div>
      )}
    </div>
  );
};

export default Documents;

