import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = ['Technology', 'Science', 'Medicine', 'History', 'Literature', 'Economics', 'Philosophy', 'Engineering', 'Mathematics', 'Arts', 'Other'];
const DOCUMENT_TYPES = [
  { value: 'article', label: '📄 Article' },
  { value: 'book', label: '📚 Book' },
  { value: 'research_paper', label: '🔬 Research Paper' },
  { value: 'thesis', label: '🎓 Thesis / Dissertation' },
  { value: 'magazine', label: '📰 Magazine' },
  { value: 'report', label: '📊 Report' },
];

const Upload = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    author: '',
    category: '',
    documentType: 'article',
    description: '',
    abstract: '',
    keywords: '',
    tags: '',
    publisher: '',
    publicationDate: '',
    doi: '',
    isbn: '',
  });
  const [pdfFile, setPdfFile] = useState(null);
  const [coverImage, setCoverImage] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleCoverChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setCoverImage(file);
      const reader = new FileReader();
      reader.onload = (ev) => setCoverPreview(ev.target.result);
      reader.readAsDataURL(file);
    }
  };

  const handlePdfDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'application/pdf') {
      setPdfFile(file);
    } else {
      toast.error('Please drop a PDF file');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!pdfFile) {
      toast.error('Please select a PDF file to upload');
      return;
    }
    if (!formData.title.trim()) {
      toast.error('Please provide a title');
      return;
    }

    setLoading(true);
    try {
      const data = new FormData();
      data.append('file', pdfFile);
      if (coverImage) data.append('coverImage', coverImage);
      Object.entries(formData).forEach(([key, val]) => {
        if (val) data.append(key, val);
      });

      const response = await axios.post('/api/documents/upload', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success(response.data.message || 'Document uploaded successfully!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-primary)' }}>
      {/* Page Header */}
      <div style={{ background: 'white', borderBottom: '1px solid var(--border-primary)', padding: '1.5rem 0' }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 style={{ fontFamily: 'Outfit, sans-serif', fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
            📤 Upload Document
          </h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '4px', fontSize: '0.9rem' }}>
            Share your research, books, or articles with the IntelliLib community.
            {user?.role === 'admin'
              ? ' As an admin, your upload will be published immediately.'
              : ' Your submission will be reviewed before publication.'}
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* ====== LEFT: File Upload + Cover ====== */}
            <div className="lg:col-span-1">

              {/* PDF Upload Drop Zone */}
              <div className="lib-card mb-6" style={{ padding: '1.5rem' }}>
                <h3 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '1rem', fontSize: '0.95rem' }}>
                  📄 PDF Document *
                </h3>
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handlePdfDrop}
                  onClick={() => document.getElementById('pdfInput').click()}
                  style={{
                    border: `2px dashed ${dragOver ? 'var(--accent-primary)' : 'var(--border-secondary)'}`,
                    borderRadius: '12px',
                    padding: '2rem 1rem',
                    textAlign: 'center',
                    cursor: 'pointer',
                    background: dragOver ? 'var(--accent-light)' : 'var(--bg-primary)',
                    transition: 'all 0.2s ease',
                  }}>
                  {pdfFile ? (
                    <div>
                      <div className="text-4xl mb-2">📕</div>
                      <p style={{ color: 'var(--accent-primary)', fontWeight: 600, fontSize: '0.875rem', wordBreak: 'break-all' }}>
                        {pdfFile.name}
                      </p>
                      <p style={{ color: 'var(--text-dim)', fontSize: '0.75rem', marginTop: '4px' }}>
                        {(pdfFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                      <button type="button" onClick={(e) => { e.stopPropagation(); setPdfFile(null); }}
                        style={{ marginTop: '8px', fontSize: '0.75rem', color: '#c62828', textDecoration: 'underline' }}>
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div className="text-4xl mb-2">📂</div>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontWeight: 600 }}>
                        Drag &amp; drop PDF here
                      </p>
                      <p style={{ color: 'var(--text-dim)', fontSize: '0.75rem', marginTop: '4px' }}>
                        or click to browse (max 50MB)
                      </p>
                    </div>
                  )}
                </div>
                <input
                  id="pdfInput"
                  type="file"
                  accept=".pdf"
                  style={{ display: 'none' }}
                  onChange={(e) => e.target.files[0] && setPdfFile(e.target.files[0])}
                />
              </div>

              {/* Cover Image Upload */}
              <div className="lib-card mb-6" style={{ padding: '1.5rem' }}>
                <h3 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '1rem', fontSize: '0.95rem' }}>
                  🖼 Cover Image <span style={{ color: 'var(--text-dim)', fontWeight: 400 }}>(optional)</span>
                </h3>
                <div
                  onClick={() => document.getElementById('coverInput').click()}
                  style={{
                    border: '2px dashed var(--border-secondary)',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    aspectRatio: '3/4',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'var(--bg-primary)',
                    position: 'relative',
                  }}>
                  {coverPreview ? (
                    <>
                      <img src={coverPreview} alt="Cover" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <div style={{
                        position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0,
                        transition: 'opacity 0.2s',
                      }} className="hover-overlay">
                        <span style={{ color: 'white', fontSize: '0.85rem', fontWeight: 600 }}>Change Image</span>
                      </div>
                    </>
                  ) : (
                    <div className="text-center p-4">
                      <div className="text-4xl mb-2">🖼</div>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Upload cover image</p>
                      <p style={{ color: 'var(--text-dim)', fontSize: '0.7rem' }}>JPG, PNG (3:4 ratio ideal)</p>
                    </div>
                  )}
                </div>
                <input
                  id="coverInput"
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleCoverChange}
                />
              </div>

              {/* Document Type */}
              <div className="lib-card" style={{ padding: '1.5rem' }}>
                <h3 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '1rem', fontSize: '0.95rem' }}>
                  📌 Document Type
                </h3>
                <div className="flex flex-col gap-2">
                  {DOCUMENT_TYPES.map(({ value, label }) => (
                    <label
                      key={value}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '10px',
                        padding: '8px 12px', borderRadius: '8px', cursor: 'pointer',
                        background: formData.documentType === value ? 'var(--accent-light)' : 'transparent',
                        border: `1px solid ${formData.documentType === value ? 'var(--accent-primary)' : 'var(--border-primary)'}`,
                        transition: 'all 0.2s ease',
                        fontSize: '0.875rem',
                        color: formData.documentType === value ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        fontWeight: formData.documentType === value ? 600 : 400,
                      }}>
                      <input
                        type="radio"
                        name="documentType"
                        value={value}
                        checked={formData.documentType === value}
                        onChange={handleChange}
                        style={{ display: 'none' }}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* ====== RIGHT: Document Details Form ====== */}
            <div className="lg:col-span-2">
              <div className="lib-card" style={{ padding: '2rem' }}>
                <h2 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '1.5rem' }}>
                  Document Details
                </h2>

                {/* Title */}
                <div className="mb-5">
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Title *
                  </label>
                  <input
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    placeholder="Enter document title"
                    className="input-field"
                    required
                  />
                </div>

                {/* Author */}
                <div className="mb-5">
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Author(s)
                  </label>
                  <input
                    name="author"
                    value={formData.author}
                    onChange={handleChange}
                    placeholder="e.g. John Smith, Jane Doe"
                    className="input-field"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4 mb-5">
                  {/* Category */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                      Category
                    </label>
                    <select name="category" value={formData.category} onChange={handleChange} className="input-field" style={{ width: '100%' }}>
                      <option value="">Select category</option>
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  {/* Publication Year */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                      Publication Date
                    </label>
                    <input
                      type="date"
                      name="publicationDate"
                      value={formData.publicationDate}
                      onChange={handleChange}
                      className="input-field"
                    />
                  </div>
                </div>

                {/* Abstract */}
                <div className="mb-5">
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Abstract
                    <span style={{ color: 'var(--text-dim)', fontWeight: 400, fontSize: '0.78rem' }}> (recommended for research papers)</span>
                  </label>
                  <textarea
                    name="abstract"
                    value={formData.abstract}
                    onChange={handleChange}
                    rows={4}
                    placeholder="Brief summary of the document's key findings and contributions..."
                    className="input-field"
                    style={{ resize: 'vertical' }}
                  />
                </div>

                {/* Description */}
                <div className="mb-5">
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Description / Synopsis
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows={3}
                    placeholder="Detailed description of the document..."
                    className="input-field"
                    style={{ resize: 'vertical' }}
                  />
                </div>

                {/* Keywords */}
                <div className="mb-5">
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Keywords
                    <span style={{ color: 'var(--text-dim)', fontWeight: 400, fontSize: '0.78rem' }}> (comma-separated)</span>
                  </label>
                  <input
                    name="keywords"
                    value={formData.keywords}
                    onChange={handleChange}
                    placeholder="e.g. machine learning, neural networks, deep learning"
                    className="input-field"
                  />
                </div>

                {/* Tags */}
                <div className="mb-5">
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Tags
                    <span style={{ color: 'var(--text-dim)', fontWeight: 400, fontSize: '0.78rem' }}> (comma-separated)</span>
                  </label>
                  <input
                    name="tags"
                    value={formData.tags}
                    onChange={handleChange}
                    placeholder="e.g. AI, research, 2024"
                    className="input-field"
                  />
                </div>

                {/* Publisher & DOI / ISBN */}
                <div className="grid grid-cols-2 gap-4 mb-5">
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                      Publisher / Journal
                    </label>
                    <input
                      name="publisher"
                      value={formData.publisher}
                      onChange={handleChange}
                      placeholder="e.g. IEEE, Springer"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                      DOI
                    </label>
                    <input
                      name="doi"
                      value={formData.doi}
                      onChange={handleChange}
                      placeholder="10.xxxx/xxxxx"
                      className="input-field"
                    />
                  </div>
                </div>

                {/* Submit */}
                <div className="flex items-center gap-4 pt-4" style={{ borderTop: '1px solid var(--border-primary)' }}>
                  <button
                    type="submit"
                    disabled={loading || !pdfFile}
                    className="btn-primary"
                    style={{ padding: '0.8rem 2rem', opacity: (loading || !pdfFile) ? 0.6 : 1 }}>
                    {loading ? (
                      <><div className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px', borderTopColor: 'white' }}></div> Uploading...</>
                    ) : (
                      <>📤 Upload Document</>
                    )}
                  </button>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {user?.role === 'admin'
                      ? '✅ Will be published immediately'
                      : '⏳ Will be reviewed before publication'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Upload;
