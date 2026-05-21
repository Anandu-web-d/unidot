import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import BookCard from '../components/BookCard';

const SEARCH_FILTERS = ['Title', 'Author', 'Keywords'];
const CATEGORIES = ['All', 'Technology', 'Science', 'Medicine', 'History', 'Literature', 'Economics'];

const Home = () => {
  const [featuredArticles, setFeaturedArticles] = useState([]);
  const [recentArticles, setRecentArticles] = useState([]);
  const [trendingArticles, setTrendingArticles] = useState([]);
  const [topAuthors, setTopAuthors] = useState([]);
  const [newestBooks, setNewestBooks] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState('Title');
  const [searchCategory, setSearchCategory] = useState('All');
  const [searchYear, setSearchYear] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const scrollRef = useRef(null);

  useEffect(() => {
    fetchHomeData();
  }, []);

  const fetchHomeData = async () => {
    try {
      const [articlesRes, authorsRes] = await Promise.all([
        axios.get('/api/documents/articles?limit=12&sort=recent'),
        axios.get('/api/authors/top?limit=6'),
      ]);

      const articles = articlesRes.data.data || [];
      setNewestBooks(articles.slice(0, 8));
      setFeaturedArticles(articles.slice(0, 3));
      setRecentArticles(articles.slice(3, 9));
      setTrendingArticles([...articles].sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0)).slice(0, 5));
      setTopAuthors(authorsRes.data.data || []);
    } catch (error) {
      console.error('Error fetching home data:', error);
      toast.error('Failed to load content');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      const params = new URLSearchParams({
        search: searchQuery,
        filter: searchFilter.toLowerCase(),
        category: searchCategory !== 'All' ? searchCategory : '',
        year: searchYear,
      });
      navigate(`/articles?${params.toString()}`);
    }
  };

  const formatDate = (date) => {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  };

  const scrollLeft = () => {
    if (scrollRef.current) scrollRef.current.scrollBy({ left: -500, behavior: 'smooth' });
  };

  const scrollRight = () => {
    if (scrollRef.current) scrollRef.current.scrollBy({ left: 500, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-primary)' }}>

      {/* =========================================
          HERO SECTION
          ========================================= */}
      <section className="hero-gradient" style={{ padding: '5rem 0 7rem' }}>
        <div className="absolute inset-0 bg-grid-pattern opacity-30"></div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">

          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-6 animate-fade-in"
            style={{ background: 'rgba(255,255,255,0.18)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.3)' }}>
            <span style={{ fontSize: '1rem' }}>📚</span>
            <span className="text-white text-sm font-semibold">AI-Powered Digital Library</span>
            <span className="badge-new">NEW</span>
          </div>

          {/* Headline */}
          <h1 className="text-white font-black mb-4 animate-slide-up"
            style={{
              fontSize: 'clamp(2.2rem, 6vw, 4rem)',
              fontFamily: 'Outfit, sans-serif',
              lineHeight: 1.15,
              textShadow: '0 2px 20px rgba(0,0,0,0.2)',
            }}>
            Discover a World of<br />
            <span style={{ color: '#bae6fd' }}>Knowledge & Research</span>
          </h1>

          <p className="mb-10 animate-slide-up"
            style={{
              color: 'rgba(255,255,255,0.85)',
              fontSize: 'clamp(1rem, 2.5vw, 1.2rem)',
              maxWidth: '600px',
              margin: '0 auto 2.5rem',
              animationDelay: '0.15s',
              lineHeight: 1.7,
            }}>
            Access thousands of books, research papers, and articles curated by top authors and researchers.
          </p>

          {/* Smart Search Bar */}
          <div className="animate-slide-up" style={{ animationDelay: '0.3s', maxWidth: '750px', margin: '0 auto 2rem' }}>
            <form onSubmit={handleSearch}>
              {/* Search Filters */}
              <div className="flex flex-wrap justify-center gap-2 mb-3">
                {SEARCH_FILTERS.map(f => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setSearchFilter(f)}
                    className={`search-filter-pill ${searchFilter === f ? 'active' : ''}`}
                    style={searchFilter === f ? { background: '#fff', color: 'var(--accent-primary)', borderColor: '#fff' } : { background: 'rgba(255,255,255,0.2)', color: 'rgba(255,255,255,0.9)', borderColor: 'rgba(255,255,255,0.4)' }}
                  >
                    {f}
                  </button>
                ))}
              </div>

              {/* Main Search Row */}
              <div className="search-bar-premium" style={{ maxWidth: '100%' }}>
                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  style={{ color: 'var(--text-dim)' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                </svg>
                <input
                  type="text"
                  placeholder={`Search by ${searchFilter.toLowerCase()}...`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ flex: 1, minWidth: 0, fontSize: '1rem', background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)' }}
                />
                {/* Year Filter */}
                <input
                  type="number"
                  placeholder="Year"
                  value={searchYear}
                  onChange={(e) => setSearchYear(e.target.value)}
                  min="1900"
                  max="2026"
                  style={{
                    width: '90px',
                    fontSize: '0.9rem',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-primary)',
                    borderRadius: '6px',
                    padding: '6px 10px',
                    color: 'var(--text-primary)',
                    outline: 'none',
                    flexShrink: 0,
                  }}
                />
                {/* Category Filter */}
                <select
                  value={searchCategory}
                  onChange={(e) => setSearchCategory(e.target.value)}
                  style={{
                    fontSize: '0.85rem',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-primary)',
                    borderRadius: '6px',
                    padding: '6px 10px',
                    color: 'var(--text-primary)',
                    outline: 'none',
                    flexShrink: 0,
                    cursor: 'pointer',
                  }}
                >
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
                <button type="submit" className="btn-primary" style={{ borderRadius: '10px', padding: '0.6rem 1.5rem', flexShrink: 0 }}>
                  Search
                </button>
              </div>
            </form>
          </div>

          {/* Quick Stats */}
          <div className="flex justify-center gap-8 animate-fade-in" style={{ animationDelay: '0.5s' }}>
            {[
              { icon: '📄', label: 'Articles', value: '5,000+' },
              { icon: '👥', label: 'Authors', value: '1,200+' },
              { icon: '📥', label: 'Downloads', value: '50K+' },
            ].map(({ icon, label, value }) => (
              <div key={label} className="text-center">
                <div className="text-2xl mb-0.5">{icon}</div>
                <div className="text-white font-bold text-lg leading-none">{value}</div>
                <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem' }}>{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Wave Divider */}
        <div className="hero-wave">
          <svg viewBox="0 0 1440 80" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
            <path d="M0,40 C360,80 1080,0 1440,40 L1440,80 L0,80 Z" fill="var(--bg-primary)"/>
          </svg>
        </div>
      </section>

      {/* =========================================
          MAIN CONTENT + SIDEBAR
          ========================================= */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="spinner" style={{ width: '48px', height: '48px' }}></div>
          </div>
        ) : (
          <div className="flex gap-8">
            {/* ====== MAIN CONTENT ====== */}
            <div style={{ flex: 1, minWidth: 0 }}>

              {/* ============ NEWEST BOOKS (Horizontal Scroll) ============ */}
              <section className="mb-12 animate-fade-in">
                <div className="section-header">
                  <h2 className="section-title">Newest Books &amp; Papers</h2>
                  <div className="flex items-center gap-3">
                    <div className="flex gap-1">
                      <button onClick={scrollLeft}
                        className="w-8 h-8 rounded-full border flex items-center justify-center transition-all hover:bg-blue-50"
                        style={{ borderColor: 'var(--border-primary)' }}>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: 'var(--text-muted)' }}>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
                        </svg>
                      </button>
                      <button onClick={scrollRight}
                        className="w-8 h-8 rounded-full border flex items-center justify-center transition-all hover:bg-blue-50"
                        style={{ borderColor: 'var(--border-primary)' }}>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: 'var(--text-muted)' }}>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
                        </svg>
                      </button>
                    </div>
                    <Link to="/articles" className="view-all-link">View All →</Link>
                  </div>
                </div>
                <div className="scroll-row" ref={scrollRef}>
                  {newestBooks.length > 0 ? newestBooks.map((doc, idx) => (
                    <div key={doc._id} className={`animate-scale-in stagger-${Math.min(idx + 1, 6)}`}>
                      <BookCard document={doc} size="md" showStats />
                    </div>
                  )) : (
                    <div style={{ color: 'var(--text-muted)', padding: '2rem' }}>
                      No books available yet. <Link to="/upload" style={{ color: 'var(--accent-primary)' }}>Upload the first one!</Link>
                    </div>
                  )}
                </div>
              </section>

              {/* ============ TRENDING THIS WEEK ============ */}
              {trendingArticles.length > 0 && (
                <section className="mb-12 animate-slide-up" style={{ animationDelay: '0.15s' }}>
                  <div className="section-header">
                    <h2 className="section-title">
                      🔥 Trending This Week
                    </h2>
                    <Link to="/articles?sort=views" className="view-all-link">View All →</Link>
                  </div>

                  <div className="trending-card" style={{ marginBottom: '1rem' }}>
                    <div className="flex gap-6 relative z-10">
                      {/* Featured Trending Item */}
                      <div style={{ flex: 1 }}>
                        <span className="badge-trending mb-3 inline-block">🔥 Most Viewed</span>
                        <h3 className="font-bold mb-2" style={{ fontSize: '1.35rem', fontFamily: 'Outfit, sans-serif', color: '#fff', lineHeight: 1.3 }}>
                          {trendingArticles[0]?.title}
                        </h3>
                        {trendingArticles[0]?.author && (
                          <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.9rem', marginBottom: '1rem' }}>
                            By {trendingArticles[0].author}
                          </p>
                        )}
                        {trendingArticles[0]?.description && (
                          <p className="line-clamp-2" style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.88rem', marginBottom: '1.5rem' }}>
                            {trendingArticles[0].description}
                          </p>
                        )}
                        <div className="flex gap-4 mb-4">
                          <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.85rem' }}>
                            👁 {trendingArticles[0]?.viewCount || 0} views
                          </span>
                          <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.85rem' }}>
                            ⬇ {trendingArticles[0]?.downloadCount || 0} downloads
                          </span>
                        </div>
                        <Link
                          to={`/articles/${trendingArticles[0]?._id}`}
                          className="btn-hero"
                          style={{ padding: '0.65rem 1.5rem', fontSize: '0.9rem' }}>
                          Read Now →
                        </Link>
                      </div>

                      {/* Other Trending Items */}
                      <div className="hidden lg:flex flex-col gap-3" style={{ width: '280px' }}>
                        {trendingArticles.slice(1, 4).map((article, idx) => (
                          <Link
                            key={article._id}
                            to={`/articles/${article._id}`}
                            className="flex items-center gap-3 p-3 rounded-lg transition-all hover:bg-white/10"
                            style={{ border: '1px solid rgba(255,255,255,0.2)' }}>
                            <span style={{ fontSize: '1.5rem', fontWeight: 900, color: 'rgba(255,255,255,0.4)', width: '28px', flexShrink: 0 }}>
                              {idx + 2}
                            </span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <p className="font-semibold line-clamp-2" style={{ color: '#fff', fontSize: '0.82rem', lineHeight: 1.4 }}>
                                {article.title}
                              </p>
                              <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.72rem' }}>
                                {article.viewCount || 0} views
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* ============ NEWEST ARTICLES ============ */}
              <section className="mb-12 animate-slide-up" style={{ animationDelay: '0.25s' }}>
                <div className="section-header">
                  <h2 className="section-title">Newest Articles &amp; Research</h2>
                  <Link to="/articles" className="view-all-link">View All →</Link>
                </div>
                <div className="flex flex-col gap-3">
                  {recentArticles.slice(0, 6).map((article, idx) => (
                    <Link
                      key={article._id}
                      to={`/articles/${article._id}`}
                      className={`article-list-item animate-slide-in-left stagger-${Math.min(idx + 1, 6)}`}
                    >
                      <div className="flex gap-4 items-start">
                        {/* Index Number */}
                        <div className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm"
                          style={{ background: 'var(--accent-light)', color: 'var(--accent-primary)' }}>
                          {idx + 1}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="flex items-start justify-between gap-4">
                            <div style={{ flex: 1, minWidth: 0 }}>
                              {article.category && (
                                <span className="badge-category mb-1 inline-block">{article.category}</span>
                              )}
                              <h3 className="font-bold line-clamp-2 mb-1"
                                style={{ fontSize: '0.95rem', color: 'var(--text-primary)', fontFamily: 'Outfit, sans-serif' }}>
                                {article.title}
                              </h3>
                              {article.author && (
                                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                  By {article.author}
                                  {article.metadata?.publisher && ` • ${article.metadata.publisher}`}
                                </p>
                              )}
                              {article.tags?.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {article.tags.slice(0, 3).map((tag, ti) => (
                                    <span key={ti} className="tag-pill">{tag}</span>
                                  ))}
                                </div>
                              )}
                            </div>
                            <div className="flex-shrink-0 text-right">
                              <p style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                                {formatDate(article.metadata?.publicationDate || article.createdAt)}
                              </p>
                              <p style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '4px' }}>
                                👁 {article.viewCount || 0}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>

              {/* ============ NEWS / BOOK HIGHLIGHTS GRID ============ */}
              {featuredArticles.length > 0 && (
                <section className="mb-12 animate-fade-in" style={{ animationDelay: '0.35s' }}>
                  <div className="section-header">
                    <h2 className="section-title">Featured Highlights</h2>
                    <Link to="/articles" className="view-all-link">View All →</Link>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {featuredArticles.map((article, idx) => (
                      <Link
                        key={article._id}
                        to={`/articles/${article._id}`}
                        className={`lib-card animate-scale-in stagger-${idx + 1}`}
                        style={{ display: 'block' }}
                      >
                        {/* Colored Top Strip */}
                        <div style={{
                          height: '140px',
                          background: idx === 0
                            ? 'linear-gradient(135deg, #1565c0, #0288d1)'
                            : idx === 1
                              ? 'linear-gradient(135deg, #6a1b9a, #8e24aa)'
                              : 'linear-gradient(135deg, #1b5e20, #2e7d32)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '3rem',
                        }}>
                          {idx === 0 ? '🔬' : idx === 1 ? '📖' : '🌿'}
                        </div>
                        <div style={{ padding: '1.2rem' }}>
                          {article.category && (
                            <span className="badge-outline mb-2 inline-block">{article.category}</span>
                          )}
                          <h3 className="font-bold line-clamp-2 mb-2"
                            style={{ fontSize: '0.95rem', color: 'var(--text-primary)', fontFamily: 'Outfit, sans-serif' }}>
                            {article.title}
                          </h3>
                          {article.author && (
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>By {article.author}</p>
                          )}
                          <div className="flex items-center justify-between mt-3 pt-3"
                            style={{ borderTop: '1px solid var(--border-light)', fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                            <span>{formatDate(article.metadata?.publicationDate || article.createdAt)}</span>
                            <span>👁 {article.viewCount || 0}</span>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              {/* ============ TOP AUTHORS ============ */}
              <section className="mb-12 animate-slide-up" style={{ animationDelay: '0.4s' }}>
                <div className="section-header">
                  <h2 className="section-title">Top Authors &amp; Researchers</h2>
                  <Link to="/authors" className="view-all-link">View All →</Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {topAuthors.map((author, idx) => (
                    <Link
                      key={author._id}
                      to={`/authors/${author._id}`}
                      className={`lib-card animate-scale-in stagger-${Math.min(idx + 1, 6)}`}
                      style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem' }}
                    >
                      <div className="flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg"
                        style={{ background: 'linear-gradient(135deg, #1565c0, #0288d1)' }}>
                        {author.name.charAt(0).toUpperCase()}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h4 className="font-bold truncate" style={{ color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                          {author.name}
                        </h4>
                        <p className="truncate" style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                          {author.affiliation || 'Independent Researcher'}
                        </p>
                        <div className="flex gap-3 mt-1">
                          <span style={{ fontSize: '0.72rem', color: 'var(--accent-primary)', fontWeight: 600 }}>
                            {author.citationCount || 0} citations
                          </span>
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                            H-index: {author.hIndex || 0}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>

              {/* ============ AI FEATURES PROMO ============ */}
              <section className="mb-12 animate-fade-in" style={{ animationDelay: '0.45s' }}>
                <div className="section-header">
                  <h2 className="section-title">AI-Powered Features</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    {
                      icon: '🔍',
                      label: 'Semantic Search',
                      desc: 'Understand research context beyond simple keywords using vector embeddings.',
                      link: '/articles',
                    },
                    {
                      icon: '🤖',
                      label: 'AI Research Assistant',
                      desc: 'Interactive chatbot to answer questions and summarize papers instantly.',
                      link: '/ai-chat',
                    },
                    {
                      icon: '📈',
                      label: 'Smart Analytics',
                      desc: 'Track reading patterns, citations, and research impact trends.',
                      link: '/ai-dashboard',
                    },
                  ].map(({ icon, label, desc, link }) => (
                    <Link
                      key={label}
                      to={link}
                      className="ai-feature-card"
                      style={{ display: 'block', textDecoration: 'none' }}>
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-2xl">{icon}</span>
                        <span className="ai-badge">AI</span>
                        <h3 className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>{label}</h3>
                      </div>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: 1.6 }}>{desc}</p>
                    </Link>
                  ))}
                </div>
              </section>

            </div>

            {/* ====== SIDEBAR ====== */}
            <aside className="hidden xl:block" style={{ width: '300px', flexShrink: 0 }}>

              {/* Apply as Author Widget */}
              <div className="sidebar-widget mb-6"
                style={{ background: 'linear-gradient(135deg, #1565c0, #0288d1)', border: 'none' }}>
                <h3 style={{ color: 'white', fontWeight: 700, fontSize: '1rem', marginBottom: '0.75rem' }}>
                  📝 Become an Author
                </h3>
                <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.85rem', marginBottom: '1rem' }}>
                  Share your research and contribute to the global knowledge base.
                </p>
                <Link to="/apply-author" className="btn-hero" style={{ width: '100%', justifyContent: 'center', padding: '0.6rem' }}>
                  Apply Now →
                </Link>
              </div>

              {/* Trending Articles Sidebar */}
              <div className="sidebar-widget">
                <h3 className="sidebar-widget-title">🔥 Trending Articles</h3>
                {trendingArticles.slice(0, 5).map((article, idx) => (
                  <Link
                    key={article._id}
                    to={`/articles/${article._id}`}
                    className="sidebar-item"
                    style={{ textDecoration: 'none' }}>
                    <span className="sidebar-item-number">{idx + 1}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p className="font-semibold line-clamp-2" style={{ color: 'var(--text-primary)', fontSize: '0.82rem', lineHeight: 1.4, margin: 0 }}>
                        {article.title}
                      </p>
                      <p style={{ color: 'var(--text-dim)', fontSize: '0.72rem', margin: '2px 0 0' }}>
                        👁 {article.viewCount || 0} views
                      </p>
                    </div>
                  </Link>
                ))}
                {trendingArticles.length === 0 && (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No trending articles yet.</p>
                )}
              </div>

              {/* Top Authors Sidebar */}
              <div className="sidebar-widget">
                <h3 className="sidebar-widget-title">👤 Top Researchers</h3>
                {topAuthors.slice(0, 5).map((author, idx) => (
                  <Link
                    key={author._id}
                    to={`/authors/${author._id}`}
                    className="sidebar-item"
                    style={{ textDecoration: 'none' }}>
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                      style={{ background: 'linear-gradient(135deg, #1565c0, #0288d1)' }}>
                      {author.name.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p className="font-semibold truncate" style={{ color: 'var(--text-primary)', fontSize: '0.82rem', margin: 0 }}>
                        {author.name}
                      </p>
                      <p style={{ color: 'var(--text-dim)', fontSize: '0.72rem', margin: '2px 0 0' }}>
                        {author.citationCount || 0} citations
                      </p>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Categories Widget */}
              <div className="sidebar-widget">
                <h3 className="sidebar-widget-title">📂 Browse Categories</h3>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.filter(c => c !== 'All').map(cat => (
                    <Link
                      key={cat}
                      to={`/articles?category=${cat}`}
                      className="tag-pill"
                      style={{ textDecoration: 'none' }}>
                      {cat}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Newsletter Widget */}
              <div className="sidebar-widget" style={{ background: 'var(--accent-light)', border: '1px solid rgba(21,101,192,0.2)' }}>
                <h3 style={{ color: 'var(--accent-primary)', fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.5rem' }}>
                  📬 Stay Updated
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: '1rem' }}>
                  Get notified about new publications and research.
                </p>
                <div className="flex flex-col gap-2">
                  <input
                    type="email"
                    placeholder="your@email.com"
                    className="input-field"
                    style={{ fontSize: '0.875rem', padding: '0.55rem 0.875rem' }}
                  />
                  <button className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '0.6rem' }}>
                    Subscribe
                  </button>
                </div>
              </div>

            </aside>
          </div>
        )}
      </div>

      {/* =========================================
          FOOTER
          ========================================= */}
      <footer className="footer-main">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-10">

            {/* Brand */}
            <div className="lg:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, #1976d2, #0288d1)' }}>
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z"/>
                  </svg>
                </div>
                <span className="font-bold text-white text-lg" style={{ fontFamily: 'Outfit, sans-serif' }}>IntelliLib</span>
              </div>
              <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.875rem', lineHeight: 1.7, marginBottom: '1.25rem' }}>
                AI-powered digital library for modern scholars and researchers. Access and share knowledge globally.
              </p>
              <div className="flex gap-3">
                {['Twitter', 'LinkedIn', 'GitHub'].map(s => (
                  <button key={s} className="w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:opacity-80"
                    style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)', fontSize: '0.7rem', fontWeight: 600 }}>
                    {s[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* Categories */}
            <div>
              <h4 className="footer-section-title">Categories</h4>
              <div className="space-y-1">
                {['Technology', 'Science', 'Medicine', 'History', 'Literature', 'Economics', 'Philosophy'].map(cat => (
                  <Link key={cat} to={`/articles?category=${cat}`} className="footer-link">{cat}</Link>
                ))}
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="footer-section-title">Quick Links</h4>
              <div className="space-y-1">
                <Link to="/" className="footer-link">Home</Link>
                <Link to="/articles" className="footer-link">Browse Articles</Link>
                <Link to="/authors" className="footer-link">Authors &amp; Researchers</Link>
                <Link to="/ai-chat" className="footer-link">AI Assistant</Link>
                <Link to="/apply-author" className="footer-link">Apply as Author</Link>
                <Link to="/register" className="footer-link">Create Account</Link>
              </div>
            </div>

            {/* Newsletter + Contact */}
            <div>
              <h4 className="footer-section-title">Stay Connected</h4>
              <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.85rem', marginBottom: '1rem' }}>
                Subscribe to receive updates on new publications.
              </p>
              <div className="flex mb-6">
                <input type="email" placeholder="Your email" className="newsletter-input" />
                <button className="px-4 py-2 text-sm font-semibold rounded-r-lg"
                  style={{ background: 'var(--accent-primary)', color: 'white', borderRadius: '0 8px 8px 0', flexShrink: 0 }}>
                  Subscribe
                </button>
              </div>
              <div className="space-y-2">
                <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.82rem' }}>
                  📧 intellilib@digitallibrary.edu
                </p>
                <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.82rem' }}>
                  📞 +1 (555) 123-4567
                </p>
                <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.82rem' }}>
                  🕐 Mon–Sat: 8:00 AM – 8:00 PM
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-6 flex flex-col sm:flex-row justify-between items-center gap-3"
            style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.82rem' }}>
              © 2026 IntelliLib Digital Library. All rights reserved.
            </p>
            <div className="flex gap-6">
              {['Privacy Policy', 'Terms of Use', 'Cookie Policy'].map(l => (
                <a key={l} href="#" className="footer-link" style={{ fontSize: '0.8rem' }}>{l}</a>
              ))}
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
};

export default Home;
