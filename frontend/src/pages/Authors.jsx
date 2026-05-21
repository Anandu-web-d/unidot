import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

const SORT_OPTIONS = [
  { value: 'citationCount', label: 'Most Citations' },
  { value: 'hIndex', label: 'Highest H-index' },
  { value: 'name', label: 'Name (A-Z)' },
];

const Authors = () => {
  const [authors, setAuthors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('citationCount');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  useEffect(() => {
    fetchAuthors();
  }, [page, sortBy]);

  const fetchAuthors = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20, sort: sortBy };
      if (searchQuery) params.search = searchQuery;
      const response = await axios.get('/api/authors', { params });
      setAuthors(response.data.data || []);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error('Error fetching authors:', error);
      toast.error('Failed to load authors');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchAuthors();
  };

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-primary)' }}>

      {/* Page Header */}
      <div style={{ background: 'white', borderBottom: '1px solid var(--border-primary)', padding: '1.5rem 0' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h1 style={{ fontFamily: 'Outfit, sans-serif', fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                👤 Authors &amp; Researchers
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '4px' }}>
                Discover scholars contributing to our knowledge base
              </p>
            </div>
            {pagination && (
              <span className="badge" style={{ fontSize: '0.85rem' }}>
                {pagination.total || 0} Researchers
              </span>
            )}
          </div>

          {/* Search + Sort Row */}
          <form onSubmit={handleSearch}>
            <div className="flex gap-3 flex-wrap">
              <div className="flex-1" style={{ minWidth: '220px', position: 'relative' }}>
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  style={{ color: 'var(--text-dim)', pointerEvents: 'none' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                </svg>
                <input
                  type="text"
                  placeholder="Search by name, affiliation, or research interests..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input-field"
                  style={{ paddingLeft: '2.25rem', width: '100%' }}
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
                className="input-field"
                style={{ width: 'auto', minWidth: '160px' }}>
                {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <button type="submit" className="btn-primary">Search</button>
            </div>
          </form>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="spinner" style={{ width: '48px', height: '48px' }}></div>
          </div>
        ) : authors.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {authors.map((author, idx) => (
                <Link
                  key={author._id}
                  to={`/authors/${author._id}`}
                  className={`lib-card animate-scale-in stagger-${Math.min(idx % 6 + 1, 6)}`}
                  style={{ display: 'block', padding: '1.5rem', textDecoration: 'none' }}
                >
                  <div className="flex items-start gap-4">
                    {/* Avatar */}
                    <div className="flex-shrink-0 w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-bold"
                      style={{ background: 'linear-gradient(135deg, #1565c0, #0288d1)' }}>
                      {author.name.charAt(0).toUpperCase()}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h3 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '2px' }}>
                        {author.name}
                      </h3>
                      {author.affiliation && (
                        <p className="truncate" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                          🏛 {author.affiliation}
                        </p>
                      )}

                      {/* Stats */}
                      <div className="flex gap-4 mb-3">
                        {[
                          { label: 'Citations', value: author.citationCount || 0 },
                          { label: 'h-index', value: author.hIndex || 0 },
                          { label: 'Papers', value: author.publications?.length || 0 },
                        ].map(({ label, value }) => (
                          <div key={label} className="text-center">
                            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--accent-primary)', lineHeight: 1 }}>
                              {value}
                            </div>
                            <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)', marginTop: '2px' }}>{label}</div>
                          </div>
                        ))}
                      </div>

                      {/* Research Interests */}
                      {author.researchInterests?.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {author.researchInterests.slice(0, 3).map((interest, i) => (
                            <span key={i} className="tag-pill">{interest}</span>
                          ))}
                          {author.researchInterests.length > 3 && (
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)', alignSelf: 'center' }}>
                              +{author.researchInterests.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* View Profile footer */}
                  <div className="flex justify-end mt-3 pt-3" style={{ borderTop: '1px solid var(--border-light)' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', fontWeight: 600 }}>
                      View Profile →
                    </span>
                  </div>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {pagination && pagination.pages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-10">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn-secondary"
                  style={{ padding: '0.5rem 1.25rem', opacity: page === 1 ? 0.5 : 1 }}>
                  ← Prev
                </button>
                <div className="flex gap-1">
                  {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => {
                    const p = i + 1;
                    return (
                      <button key={p} onClick={() => setPage(p)}
                        style={{
                          width: '36px', height: '36px', borderRadius: '8px', fontSize: '0.875rem', fontWeight: 600,
                          background: page === p ? 'var(--accent-primary)' : 'transparent',
                          color: page === p ? 'white' : 'var(--text-muted)',
                          border: `1px solid ${page === p ? 'var(--accent-primary)' : 'var(--border-primary)'}`,
                          cursor: 'pointer', transition: 'all 0.2s',
                        }}>
                        {p}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => setPage(p => Math.min(pagination.pages, p + 1))}
                  disabled={page === pagination.pages}
                  className="btn-secondary"
                  style={{ padding: '0.5rem 1.25rem', opacity: page === pagination.pages ? 0.5 : 1 }}>
                  Next →
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="lib-card text-center" style={{ padding: '4rem 2rem' }}>
            <div className="text-6xl mb-4">👤</div>
            <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', fontWeight: 600, marginBottom: '8px' }}>
              No authors found.
            </p>
            <p style={{ color: 'var(--text-dim)', fontSize: '0.875rem' }}>
              {searchQuery ? 'Try a different search query.' : 'Be the first to apply as an Author!'}
            </p>
            <Link to="/apply-author" className="btn-primary" style={{ marginTop: '1.5rem', display: 'inline-flex' }}>
              Apply as Author →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Authors;
