import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const ArticleDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    fetchArticle();
  }, [id]);

  const fetchArticle = async () => {
    try {
      const response = await axios.get(`/api/documents/articles/${id}`);
      setArticle(response.data.data);
    } catch (error) {
      console.error('Error fetching article:', error);
      toast.error('Failed to load article');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!user) {
      toast.error('Please login to download');
      navigate('/login');
      return;
    }
    if (!article?.fileUrl) {
      toast.error('No file available');
      return;
    }
    setDownloading(true);
    try {
      // Increment download count via API
      try {
        await axios.post(`/api/documents/${id}/download`);
      } catch (e) {
        // Non-blocking — download still proceeds
      }
      window.open(article.fileUrl, '_blank');
      toast.success('Download started!');
    } catch (error) {
      toast.error('Download failed');
    } finally {
      setDownloading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => toast.success('Copied to clipboard!'));
  };

  const formatDate = (date) => {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric',
    });
  };

  const formatCitation = (article) => {
    const authors = article.author || 'Unknown Author';
    const year = article.metadata?.publicationDate
      ? new Date(article.metadata.publicationDate).getFullYear()
      : new Date(article.createdAt).getFullYear();
    const publisher = article.metadata?.publisher || 'IntelliLib Digital Library';
    return `${authors} (${year}). ${article.title}. ${publisher}.`;
  };

  const getIntroduction = (article) => {
    // Use extractedText if available (from AI extraction)
    if (article.extractedText && article.extractedText.length > 100) {
      return article.extractedText.slice(0, 1500);
    }
    if (article.description && article.description.length > 50) {
      return article.description;
    }
    return null;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen" style={{ background: 'var(--bg-primary)' }}>
        <div className="text-center">
          <div className="spinner mx-auto mb-4" style={{ width: '48px', height: '48px' }}></div>
          <p style={{ color: 'var(--text-muted)' }}>Loading article...</p>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-primary)' }}>
        <div className="text-center">
          <div className="text-6xl mb-4">📄</div>
          <h2 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Article Not Found</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>The article you're looking for doesn't exist.</p>
          <Link to="/articles" className="btn-primary">Browse Articles</Link>
        </div>
      </div>
    );
  }

  const introduction = getIntroduction(article);

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-primary)' }}>

      {/* Breadcrumb & Header */}
      <div style={{ background: 'white', borderBottom: '1px solid var(--border-primary)', padding: '1rem 0' }}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
            <Link to="/" style={{ color: 'var(--accent-primary)' }}>Home</Link>
            <span>›</span>
            <Link to="/articles" style={{ color: 'var(--accent-primary)' }}>Articles</Link>
            <span>›</span>
            <span className="line-clamp-1">{article.title}</span>
          </div>
          <div className="flex flex-wrap gap-2 mb-3">
            {article.category && (
              <span className="badge-outline">{article.category}</span>
            )}
            {article.documentType && (
              <span className="badge" style={{ background: 'var(--accent-light)', color: 'var(--accent-primary)' }}>
                {article.documentType}
              </span>
            )}
            {(article.viewCount || 0) > 100 && (
              <span className="badge-trending">🔥 Popular</span>
            )}
          </div>
          <h1 className="font-black mb-4"
            style={{
              fontSize: 'clamp(1.5rem, 4vw, 2.25rem)',
              color: 'var(--text-primary)',
              fontFamily: 'Outfit, sans-serif',
              lineHeight: 1.25,
            }}>
            {article.title}
          </h1>

          {/* Author Profile Row */}
          <div className="flex flex-wrap items-center gap-4 mb-4">
            {article.author && (
              <div className="flex items-center gap-3 p-3 rounded-xl"
                style={{ background: 'var(--accent-light)', border: '1px solid rgba(21,101,192,0.2)' }}>
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                  style={{ background: 'linear-gradient(135deg, #1565c0, #0288d1)', flexShrink: 0 }}>
                  {article.author.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold" style={{ color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                    {article.author}
                  </p>
                  {article.metadata?.publisher && (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                      {article.metadata.publisher}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-4 text-sm" style={{ color: 'var(--text-muted)' }}>
              {article.metadata?.publicationDate && (
                <span className="flex items-center gap-1">
                  📅 {formatDate(article.metadata.publicationDate)}
                </span>
              )}
              <span className="flex items-center gap-1">👁 {article.viewCount || 0} views</span>
              <span className="flex items-center gap-1">⬇ {article.downloadCount || 0} downloads</span>
              {article.metadata?.doi && (
                <span className="flex items-center gap-1">
                  DOI: <a href={`https://doi.org/${article.metadata.doi}`} target="_blank" rel="noreferrer"
                    style={{ color: 'var(--accent-primary)' }}>{article.metadata.doi}</a>
                </span>
              )}
            </div>
          </div>

          {/* Tags */}
          {article.tags?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {article.tags.map((tag, idx) => (
                <Link key={idx} to={`/articles?search=${tag}`} className="tag-pill">#{tag}</Link>
              ))}
            </div>
          )}
          {article.keywords?.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {article.keywords.map((kw, idx) => (
                <span key={idx} className="badge-category">🔑 {kw}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">

          {/* Left: Main Reading Column */}
          <div style={{ flex: 1, minWidth: 0 }}>

            {/* Download CTA Card */}
            {article.fileUrl && (
              <div className="pdf-viewer-container mb-8 animate-fade-in"
                style={{
                  background: 'linear-gradient(135deg, #1565c0, #0288d1)',
                  border: 'none',
                  padding: '1.5rem 2rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  flexWrap: 'wrap',
                }}>
                <div>
                  <p className="font-bold text-white text-lg mb-1">📄 Full PDF Available</p>
                  <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.875rem' }}>
                    {article.fileSize
                      ? `${(article.fileSize / 1024 / 1024).toFixed(1)} MB`
                      : 'Click to download the full document'}
                    {article.metadata?.pages && ` • ${article.metadata.pages} pages`}
                  </p>
                </div>
                <button
                  onClick={handleDownload}
                  disabled={downloading}
                  className="btn-hero"
                  style={{ flexShrink: 0 }}>
                  {downloading ? (
                    <><div className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px', borderTopColor: 'var(--accent-primary)' }}></div> Downloading...</>
                  ) : (
                    <>⬇ Download PDF</>
                  )}
                </button>
              </div>
            )}

            {/* Abstract */}
            {(article.abstract || article.description || article.summary) && (
              <div className="lib-card mb-6 animate-slide-up" style={{ padding: '1.75rem' }}>
                <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ background: 'var(--accent-light)', color: 'var(--accent-primary)', padding: '2px 10px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 700 }}>ABSTRACT</span>
                </h2>
                <p className="pdf-preview-text" style={{ fontSize: '0.95rem', lineHeight: 1.85, color: 'var(--text-secondary)' }}>
                  {article.abstract || article.description || article.summary}
                </p>
              </div>
            )}

            {/* Extracted Introduction */}
            {introduction && introduction !== (article.abstract || article.description) && (
              <div className="lib-card mb-6 animate-slide-up" style={{ padding: '1.75rem', animationDelay: '0.15s' }}>
                <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ background: '#e8f5e9', color: '#2e7d32', padding: '2px 10px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 700 }}>INTRODUCTION</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 400 }}>AI Extracted</span>
                </h2>
                <p className="pdf-preview-text" style={{ fontSize: '0.93rem', color: 'var(--text-secondary)' }}>
                  {introduction}
                  {introduction.length >= 1500 && '...'}
                </p>
              </div>
            )}

            {/* No Abstract Placeholder */}
            {!article.abstract && !article.description && !article.summary && (
              <div className="lib-card mb-6 text-center" style={{ padding: '3rem' }}>
                <div className="text-5xl mb-3">📋</div>
                <p style={{ color: 'var(--text-muted)' }}>No abstract available for this document.</p>
              </div>
            )}

            {/* Publication Details */}
            <div className="lib-card mb-6 animate-slide-up" style={{ padding: '1.5rem', animationDelay: '0.25s' }}>
              <h3 style={{ fontFamily: 'Outfit, sans-serif', fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '1rem' }}>
                Publication Details
              </h3>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Author', value: article.author },
                  { label: 'Publisher', value: article.metadata?.publisher },
                  { label: 'Publication Date', value: article.metadata?.publicationDate ? formatDate(article.metadata.publicationDate) : null },
                  { label: 'DOI', value: article.metadata?.doi },
                  { label: 'ISBN', value: article.metadata?.isbn },
                  { label: 'Pages', value: article.metadata?.pages },
                  { label: 'Category', value: article.category },
                  { label: 'Document Type', value: article.documentType },
                ].filter(item => item.value).map(({ label, value }) => (
                  <div key={label}>
                    <dt style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>
                      {label}
                    </dt>
                    <dd style={{ fontSize: '0.875rem', color: 'var(--text-primary)', fontWeight: 500 }}>{value}</dd>
                  </div>
                ))}
              </div>
            </div>

            {/* Citation Box */}
            <div className="lib-card animate-slide-up" style={{ padding: '1.5rem', animationDelay: '0.35s' }}>
              <div className="flex items-center justify-between mb-3">
                <h3 style={{ fontFamily: 'Outfit, sans-serif', fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  📝 Citation (APA)
                </h3>
                <button
                  onClick={() => copyToClipboard(formatCitation(article))}
                  className="btn-secondary"
                  style={{ padding: '0.35rem 1rem', fontSize: '0.8rem' }}>
                  Copy
                </button>
              </div>
              <div style={{
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-primary)',
                borderRadius: '8px',
                padding: '1rem',
                fontFamily: 'Georgia, serif',
                fontSize: '0.875rem',
                lineHeight: 1.7,
                color: 'var(--text-secondary)',
              }}>
                {formatCitation(article)}
              </div>
            </div>
          </div>

          {/* Right: Sticky Sidebar */}
          <div className="hidden lg:block" style={{ width: '260px', flexShrink: 0 }}>
            <div style={{ position: 'sticky', top: '80px' }}>

              {/* Quick Actions */}
              <div className="sidebar-widget mb-4">
                <h3 className="sidebar-widget-title">Quick Actions</h3>
                <div className="flex flex-col gap-2">
                  {article.fileUrl && (
                    <button onClick={handleDownload} disabled={downloading} className="btn-primary" style={{ justifyContent: 'center', width: '100%', padding: '0.65rem' }}>
                      ⬇ Download PDF
                    </button>
                  )}
                  <button
                    onClick={() => copyToClipboard(formatCitation(article))}
                    className="btn-secondary" style={{ justifyContent: 'center', width: '100%', padding: '0.6rem' }}>
                    Copy Citation
                  </button>
                  <button
                    onClick={() => copyToClipboard(window.location.href)}
                    className="btn-secondary" style={{ justifyContent: 'center', width: '100%', padding: '0.6rem', fontSize: '0.85rem' }}>
                    🔗 Share Link
                  </button>
                </div>
              </div>

              {/* Stats */}
              <div className="sidebar-widget mb-4">
                <h3 className="sidebar-widget-title">Statistics</h3>
                <div className="space-y-3">
                  {[
                    { icon: '👁', label: 'Views', value: article.viewCount || 0 },
                    { icon: '⬇', label: 'Downloads', value: article.downloadCount || 0 },
                    { icon: '📅', label: 'Added', value: formatDate(article.createdAt) },
                  ].map(({ icon, label, value }) => (
                    <div key={label} className="flex items-center justify-between">
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{icon} {label}</span>
                      <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>{value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Navigate Back */}
              <div className="sidebar-widget">
                <Link to="/articles" className="btn-secondary" style={{ width: '100%', justifyContent: 'center', display: 'flex' }}>
                  ← Back to Articles
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ArticleDetail;
