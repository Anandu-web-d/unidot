import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const TABS = [
  { id: 'documents', label: '📄 Pending Documents' },
  { id: 'applications', label: '✍️ Author Applications' },
  { id: 'stats', label: '📊 Overview' },
];

const AdminApproval = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('documents');
  const [pendingDocuments, setPendingDocuments] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectTarget, setRejectTarget] = useState(null); // 'document' | 'application'
  const [appFilter, setAppFilter] = useState('all');

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchAll();
    }
  }, [user]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [docsRes, appsRes] = await Promise.all([
        axios.get('/api/documents/pending'),
        axios.get('/api/author-applications'),
      ]);
      setPendingDocuments(docsRes.data.data || []);
      setApplications(appsRes.data.data || []);
    } catch (error) {
      console.error('Error fetching admin data:', error);
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveDocument = async (documentId) => {
    try {
      await axios.post(`/api/documents/${documentId}/approve`);
      toast.success('✅ Document approved and published!');
      fetchAll();
    } catch (error) {
      toast.error('Failed to approve document');
    }
  };

  const handleRejectDocument = async () => {
    if (!selectedDoc) return;
    try {
      await axios.post(`/api/documents/${selectedDoc._id}/reject`, { reason: rejectReason });
      toast.success('Document rejected');
      setShowRejectModal(false);
      setSelectedDoc(null);
      setRejectReason('');
      fetchAll();
    } catch (error) {
      toast.error('Failed to reject document');
    }
  };

  const handleApproveApplication = async (id) => {
    try {
      await axios.put(`/api/author-applications/${id}/approve`);
      toast.success('✅ Application approved! User role upgraded to Researcher.');
      fetchAll();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to approve application');
    }
  };

  const handleRejectApplication = async (id) => {
    try {
      await axios.put(`/api/author-applications/${id}/reject`, { reason: rejectReason });
      toast.success('Application rejected');
      setShowRejectModal(false);
      setSelectedDoc(null);
      setRejectReason('');
      fetchAll();
    } catch (error) {
      toast.error('Failed to reject application');
    }
  };

  const openRejectModal = (item, type) => {
    setSelectedDoc(item);
    setRejectTarget(type);
    setShowRejectModal(true);
  };

  const handleReject = () => {
    if (rejectTarget === 'application') {
      handleRejectApplication(selectedDoc._id);
    } else {
      handleRejectDocument();
    }
  };

  const formatDate = (date) => {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: { bg: '#fff8e1', color: '#f57c00', label: '⏳ Pending' },
      under_review: { bg: '#e3f2fd', color: '#1565c0', label: '🔍 Under Review' },
      approved: { bg: '#e8f5e9', color: '#2e7d32', label: '✅ Approved' },
      rejected: { bg: '#ffebee', color: '#c62828', label: '❌ Rejected' },
    };
    const s = styles[status] || styles.pending;
    return (
      <span style={{ background: s.bg, color: s.color, padding: '3px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700 }}>
        {s.label}
      </span>
    );
  };

  const filteredApps = appFilter === 'all' ? applications : applications.filter(a => a.status === appFilter);

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-primary)' }}>
        <div className="lib-card text-center" style={{ padding: '3rem', maxWidth: '400px' }}>
          <div className="text-6xl mb-4">🔒</div>
          <p style={{ color: 'var(--text-muted)' }}>Admin access required</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-primary)' }}>
      {/* Header */}
      <div style={{ background: 'white', borderBottom: '1px solid var(--border-primary)', padding: '1.5rem 0' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 style={{ fontFamily: 'Outfit, sans-serif', fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                🛡 Admin Panel
              </h1>
              <p style={{ color: 'var(--text-muted)', marginTop: '4px', fontSize: '0.875rem' }}>
                Manage documents, author applications, and platform content
              </p>
            </div>
            <button onClick={fetchAll} className="btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
              🔄 Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Pending Docs', value: pendingDocuments.length, icon: '📄', color: '#f57c00', bg: '#fff8e1' },
            { label: 'New Applications', value: applications.filter(a => a.status === 'pending').length, icon: '✍️', color: '#1565c0', bg: '#e3f2fd' },
            { label: 'Approved Apps', value: applications.filter(a => a.status === 'approved').length, icon: '✅', color: '#2e7d32', bg: '#e8f5e9' },
            { label: 'Total Applications', value: applications.length, icon: '📋', color: '#6a1b9a', bg: '#f3e5f5' },
          ].map(({ label, value, icon, color, bg }) => (
            <div key={label} className="lib-card" style={{ padding: '1rem 1.25rem', background: bg, border: `1px solid ${color}30` }}>
              <div className="flex items-center justify-between">
                <div>
                  <p style={{ fontSize: '0.78rem', color, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</p>
                  <p style={{ fontSize: '1.75rem', fontWeight: 800, color, lineHeight: 1.1 }}>{value}</p>
                </div>
                <span style={{ fontSize: '2rem' }}>{icon}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '0.6rem 1.25rem',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '0.875rem',
                cursor: 'pointer',
                border: `1px solid ${activeTab === tab.id ? 'var(--accent-primary)' : 'var(--border-primary)'}`,
                background: activeTab === tab.id ? 'var(--accent-primary)' : 'white',
                color: activeTab === tab.id ? 'white' : 'var(--text-muted)',
                transition: 'all 0.2s ease',
              }}>
              {tab.label}
              {tab.id === 'documents' && pendingDocuments.length > 0 && (
                <span style={{ marginLeft: '6px', background: '#f57c00', color: 'white', borderRadius: '10px', padding: '1px 6px', fontSize: '0.72rem' }}>
                  {pendingDocuments.length}
                </span>
              )}
              {tab.id === 'applications' && applications.filter(a => a.status === 'pending').length > 0 && (
                <span style={{ marginLeft: '6px', background: '#c62828', color: 'white', borderRadius: '10px', padding: '1px 6px', fontSize: '0.72rem' }}>
                  {applications.filter(a => a.status === 'pending').length}
                </span>
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="spinner" style={{ width: '48px', height: '48px' }}></div>
          </div>
        ) : (
          <>
            {/* ====== DOCUMENTS TAB ====== */}
            {activeTab === 'documents' && (
              <div className="space-y-4">
                {pendingDocuments.length > 0 ? pendingDocuments.map((doc) => (
                  <div key={doc._id} className="lib-card" style={{ padding: '1.5rem' }}>
                    <div className="flex items-start justify-between gap-4">
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="flex flex-wrap gap-2 mb-2">
                          <span style={{ background: '#fff8e1', color: '#f57c00', padding: '2px 10px', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 700 }}>
                            ⏳ Pending
                          </span>
                          {doc.category && <span className="badge-category">{doc.category}</span>}
                          {doc.documentType && <span className="badge-outline">{doc.documentType}</span>}
                        </div>
                        <h3 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
                          {doc.title}
                        </h3>
                        {doc.author && (
                          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '4px' }}>By {doc.author}</p>
                        )}
                        {doc.description && (
                          <p className="line-clamp-2" style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginBottom: '8px' }}>
                            {doc.description}
                          </p>
                        )}
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                          Submitted by: <strong>{doc.uploadedBy?.name || 'Unknown'}</strong> ({doc.uploadedBy?.email}) • {formatDate(doc.createdAt)}
                        </p>
                        {doc.tags?.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {doc.tags.slice(0, 5).map((tag, idx) => <span key={idx} className="tag-pill">{tag}</span>)}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col gap-2 flex-shrink-0">
                        <button onClick={() => handleApproveDocument(doc._id)}
                          style={{ padding: '8px 20px', background: '#2e7d32', color: 'white', borderRadius: '8px', fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer', border: 'none' }}>
                          ✓ Approve
                        </button>
                        <button onClick={() => openRejectModal(doc, 'document')}
                          style={{ padding: '8px 20px', background: '#c62828', color: 'white', borderRadius: '8px', fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer', border: 'none' }}>
                          ✗ Reject
                        </button>
                        {doc.fileUrl && (
                          <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer"
                            style={{ padding: '8px 20px', background: 'var(--accent-light)', color: 'var(--accent-primary)', borderRadius: '8px', fontWeight: 600, fontSize: '0.875rem', textAlign: 'center', border: '1px solid var(--accent-primary)', textDecoration: 'none' }}>
                            View PDF
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                )) : (
                  <div className="lib-card text-center" style={{ padding: '3rem' }}>
                    <div className="text-5xl mb-3">✅</div>
                    <p style={{ color: 'var(--text-muted)', fontWeight: 600 }}>No pending documents. All caught up!</p>
                  </div>
                )}
              </div>
            )}

            {/* ====== APPLICATIONS TAB ====== */}
            {activeTab === 'applications' && (
              <div>
                {/* Filter tabs */}
                <div className="flex gap-2 mb-4">
                  {['all', 'pending', 'approved', 'rejected'].map(f => (
                    <button key={f} onClick={() => setAppFilter(f)}
                      style={{
                        padding: '4px 14px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 600,
                        cursor: 'pointer', border: '1px solid', transition: 'all 0.2s',
                        background: appFilter === f ? 'var(--accent-primary)' : 'white',
                        color: appFilter === f ? 'white' : 'var(--text-muted)',
                        borderColor: appFilter === f ? 'var(--accent-primary)' : 'var(--border-primary)',
                      }}>
                      {f.charAt(0).toUpperCase() + f.slice(1)}
                    </button>
                  ))}
                </div>

                <div className="space-y-4">
                  {filteredApps.length > 0 ? filteredApps.map((app) => (
                    <div key={app._id} className="lib-card" style={{ padding: '1.5rem' }}>
                      <div className="flex items-start justify-between gap-4">
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="flex flex-wrap gap-2 mb-2">
                            {getStatusBadge(app.status)}
                            {app.qualification && <span className="badge-category">{app.qualification}</span>}
                          </div>
                          <h3 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
                            {app.name}
                          </h3>
                          <p style={{ fontSize: '0.875rem', color: 'var(--accent-primary)', marginBottom: '4px' }}>{app.email}</p>
                          {app.institution && (
                            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                              🏛 {app.institution} {app.specialization && `• ${app.specialization}`}
                            </p>
                          )}
                          <p className="line-clamp-2" style={{ fontSize: '0.82rem', color: 'var(--text-dim)', marginBottom: '8px' }}>
                            {app.experience}
                          </p>
                          {app.portfolio && (
                            <a href={app.portfolio} target="_blank" rel="noreferrer" style={{ fontSize: '0.78rem', color: 'var(--accent-primary)' }}>
                              🔗 Portfolio
                            </a>
                          )}
                          <p style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '6px' }}>
                            Applied: {formatDate(app.submittedAt)}
                          </p>
                        </div>
                        {app.status === 'pending' && (
                          <div className="flex flex-col gap-2 flex-shrink-0">
                            <button onClick={() => handleApproveApplication(app._id)}
                              style={{ padding: '8px 20px', background: '#2e7d32', color: 'white', borderRadius: '8px', fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer', border: 'none' }}>
                              ✓ Approve
                            </button>
                            <button onClick={() => openRejectModal(app, 'application')}
                              style={{ padding: '8px 20px', background: '#c62828', color: 'white', borderRadius: '8px', fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer', border: 'none' }}>
                              ✗ Reject
                            </button>
                            {app.documentPath && (
                              <a href={app.documentPath} target="_blank" rel="noreferrer"
                                style={{ padding: '8px 20px', background: 'var(--accent-light)', color: 'var(--accent-primary)', borderRadius: '8px', fontWeight: 600, fontSize: '0.875rem', textAlign: 'center', border: '1px solid var(--accent-primary)', textDecoration: 'none' }}>
                                View Doc
                              </a>
                            )}
                          </div>
                        )}
                        {app.status !== 'pending' && (
                          <div style={{ textAlign: 'right', fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                            <p>Reviewed: {formatDate(app.reviewedAt)}</p>
                            {app.rejectionReason && <p style={{ color: '#c62828', marginTop: '4px' }}>Reason: {app.rejectionReason}</p>}
                          </div>
                        )}
                      </div>
                    </div>
                  )) : (
                    <div className="lib-card text-center" style={{ padding: '3rem' }}>
                      <div className="text-5xl mb-3">📋</div>
                      <p style={{ color: 'var(--text-muted)', fontWeight: 600 }}>No {appFilter !== 'all' ? appFilter : ''} applications found.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ====== STATS TAB ====== */}
            {activeTab === 'stats' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="lib-card" style={{ padding: '1.5rem' }}>
                  <h3 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
                    📄 Document Queue
                  </h3>
                  <div className="space-y-3">
                    {[
                      { label: 'Pending Review', value: pendingDocuments.length, color: '#f57c00' },
                    ].map(({ label, value, color }) => (
                      <div key={label} className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'var(--bg-primary)' }}>
                        <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{label}</span>
                        <span style={{ fontSize: '1.25rem', fontWeight: 800, color }}>{value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lib-card" style={{ padding: '1.5rem' }}>
                  <h3 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
                    ✍️ Application Stats
                  </h3>
                  <div className="space-y-3">
                    {[
                      { label: 'Total Applications', value: applications.length, color: 'var(--text-primary)' },
                      { label: 'Pending', value: applications.filter(a => a.status === 'pending').length, color: '#f57c00' },
                      { label: 'Approved', value: applications.filter(a => a.status === 'approved').length, color: '#2e7d32' },
                      { label: 'Rejected', value: applications.filter(a => a.status === 'rejected').length, color: '#c62828' },
                    ].map(({ label, value, color }) => (
                      <div key={label} className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'var(--bg-primary)' }}>
                        <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{label}</span>
                        <span style={{ fontSize: '1.25rem', fontWeight: 800, color }}>{value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 animate-fade-in"
          style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="lib-card" style={{ maxWidth: '440px', width: '90%', padding: '2rem', margin: '1rem' }}>
            <h3 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: '1.15rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
              ✗ Reject {rejectTarget === 'application' ? 'Application' : 'Document'}
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              {selectedDoc?.name || selectedDoc?.title}
            </p>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Reason for Rejection (optional)
            </label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={4}
              placeholder="Provide a brief reason..."
              className="input-field mb-4"
              style={{ resize: 'vertical' }}
            />
            <div className="flex gap-3">
              <button onClick={handleReject}
                style={{ flex: 1, padding: '0.7rem', background: '#c62828', color: 'white', borderRadius: '8px', fontWeight: 600, cursor: 'pointer', border: 'none' }}>
                Confirm Reject
              </button>
              <button onClick={() => { setShowRejectModal(false); setSelectedDoc(null); setRejectReason(''); }}
                style={{ flex: 1, padding: '0.7rem', background: 'var(--bg-tertiary)', color: 'var(--text-secondary)', borderRadius: '8px', fontWeight: 600, cursor: 'pointer', border: '1px solid var(--border-primary)' }}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminApproval;
