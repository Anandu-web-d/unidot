import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const QUALIFICATIONS = [
  'Bachelor\'s Degree',
  'Master\'s Degree (MSc/MA)',
  'Doctorate (PhD)',
  'Post-Doctoral Fellow',
  'Professor',
  'Associate Professor',
  'Research Fellow',
  'Industry Expert',
  'Other',
];

const SPECIALIZATIONS = [
  'Technology & Computer Science',
  'Natural Sciences',
  'Medical & Health Sciences',
  'Social Sciences',
  'Humanities & Arts',
  'Economics & Business',
  'Engineering',
  'Mathematics & Statistics',
  'Environmental Sciences',
  'Other',
];

const ApplyAuthor = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [document, setDocument] = useState(null);

  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: '',
    qualification: '',
    specialization: '',
    institution: '',
    experience: '',
    portfolio: '',
    previousPublications: '',
  });

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.qualification || !formData.experience) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const data = new FormData();
      Object.entries(formData).forEach(([k, v]) => { if (v) data.append(k, v); });
      if (document) data.append('document', document);

      const response = await axios.post('/api/author-applications', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success(response.data.message || 'Application submitted!');
      setSubmitted(true);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Submission failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-primary)', padding: '2rem' }}>
        <div className="lib-card text-center" style={{ maxWidth: '520px', width: '100%', padding: '3rem 2rem' }}>
          <div className="text-6xl mb-4">🎉</div>
          <h2 style={{ fontFamily: 'Outfit, sans-serif', fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '1rem' }}>
            Application Submitted!
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', lineHeight: 1.7 }}>
            Thank you for applying to become an Author/Researcher on IntelliLib.
            Our team will review your application within <strong>3–5 business days</strong> and notify you via email.
          </p>
          <div style={{ background: 'var(--accent-light)', borderRadius: '10px', padding: '1rem', marginBottom: '2rem', border: '1px solid rgba(21,101,192,0.15)' }}>
            <p style={{ color: 'var(--accent-primary)', fontSize: '0.875rem', margin: 0 }}>
              📧 A confirmation has been recorded for <strong>{formData.email}</strong>
            </p>
          </div>
          <div className="flex gap-3 justify-center">
            <Link to="/" className="btn-primary">Return to Home</Link>
            <Link to="/articles" className="btn-secondary">Browse Articles</Link>
          </div>
        </div>
      </div>
    );
  }

  const steps = [
    { num: 1, label: 'Personal Info' },
    { num: 2, label: 'Academic Background' },
    { num: 3, label: 'Portfolio & Documents' },
  ];

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-primary)' }}>

      {/* Hero Banner */}
      <div className="hero-gradient" style={{ padding: '3rem 0 4rem' }}>
        <div className="absolute inset-0 bg-grid-pattern opacity-20"></div>
        <div className="max-w-3xl mx-auto px-4 text-center relative z-10">
          <div className="text-5xl mb-4">✍️</div>
          <h1 className="text-white font-black mb-3"
            style={{ fontFamily: 'Outfit, sans-serif', fontSize: 'clamp(1.75rem, 5vw, 2.75rem)' }}>
            Apply as Author / Researcher
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '1.05rem', maxWidth: '550px', margin: '0 auto' }}>
            Join IntelliLib's growing community of scholars. Share your expertise and contribute to the world's knowledge.
          </p>
        </div>
        <div className="hero-wave">
          <svg viewBox="0 0 1440 60" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
            <path d="M0,30 C360,60 1080,0 1440,30 L1440,60 L0,60 Z" fill="var(--bg-primary)"/>
          </svg>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Progress Steps */}
        <div className="lib-card mb-8" style={{ padding: '1.25rem 1.5rem' }}>
          <div className="flex items-center" style={{ gap: 0 }}>
            {steps.map((s, idx) => (
              <div key={s.num} style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
                <div
                  onClick={() => step > s.num && setStep(s.num)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    cursor: step > s.num ? 'pointer' : 'default',
                  }}>
                  <div style={{
                    width: '32px', height: '32px', borderRadius: '50%', flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 700, fontSize: '0.875rem',
                    background: step >= s.num ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                    color: step >= s.num ? 'white' : 'var(--text-muted)',
                    transition: 'all 0.3s ease',
                  }}>
                    {step > s.num ? '✓' : s.num}
                  </div>
                  <span style={{
                    fontSize: '0.85rem', fontWeight: step === s.num ? 700 : 500,
                    color: step === s.num ? 'var(--accent-primary)' : step > s.num ? 'var(--text-muted)' : 'var(--text-dim)',
                    display: 'block',
                  }}>
                    {s.label}
                  </span>
                </div>
                {idx < steps.length - 1 && (
                  <div style={{
                    flex: 1, height: '2px', margin: '0 12px',
                    background: step > s.num ? 'var(--accent-primary)' : 'var(--border-primary)',
                    transition: 'all 0.3s ease',
                  }} />
                )}
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {/* ======= STEP 1: Personal Info ======= */}
          {step === 1 && (
            <div className="lib-card animate-fade-in" style={{ padding: '2rem' }}>
              <h2 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '1.5rem' }}>
                👤 Personal Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Full Name *
                  </label>
                  <input name="name" value={formData.name} onChange={handleChange}
                    placeholder="Dr. John Smith" className="input-field" required />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Email Address *
                  </label>
                  <input name="email" type="email" value={formData.email} onChange={handleChange}
                    placeholder="john.smith@university.edu" className="input-field" required />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Phone Number
                  </label>
                  <input name="phone" value={formData.phone} onChange={handleChange}
                    placeholder="+1 (555) 123-4567" className="input-field" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Institution / Organization
                  </label>
                  <input name="institution" value={formData.institution} onChange={handleChange}
                    placeholder="University / Research Center" className="input-field" />
                </div>
              </div>

              {/* Benefits */}
              <div className="mt-8 p-4 rounded-xl" style={{ background: 'var(--accent-light)', border: '1px solid rgba(21,101,192,0.15)' }}>
                <h3 style={{ color: 'var(--accent-primary)', fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                  ✨ Author Benefits
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    '📄 Upload papers and books',
                    '👤 Author profile page',
                    '📈 Track citations & views',
                    '🌍 Global audience reach',
                    '🤝 Collaborate with others',
                    '🏆 Get recognized',
                  ].map(b => (
                    <div key={b} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {b}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end mt-6">
                <button type="button" onClick={() => {
                  if (!formData.name || !formData.email) { toast.error('Please fill in your name and email'); return; }
                  setStep(2);
                }} className="btn-primary">
                  Next: Academic Background →
                </button>
              </div>
            </div>
          )}

          {/* ======= STEP 2: Academic Background ======= */}
          {step === 2 && (
            <div className="lib-card animate-fade-in" style={{ padding: '2rem' }}>
              <h2 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '1.5rem' }}>
                🎓 Academic Background
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Highest Qualification *
                  </label>
                  <select name="qualification" value={formData.qualification} onChange={handleChange}
                    className="input-field" style={{ width: '100%' }} required>
                    <option value="">Select qualification</option>
                    {QUALIFICATIONS.map(q => <option key={q} value={q}>{q}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Area of Specialization *
                  </label>
                  <select name="specialization" value={formData.specialization} onChange={handleChange}
                    className="input-field" style={{ width: '100%' }}>
                    <option value="">Select specialization</option>
                    {SPECIALIZATIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="mb-5">
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Experience & Background *
                  <span style={{ color: 'var(--text-dim)', fontWeight: 400 }}> (min 100 characters)</span>
                </label>
                <textarea
                  name="experience"
                  value={formData.experience}
                  onChange={handleChange}
                  rows={5}
                  placeholder="Describe your research experience, positions held, institutions worked at, years of experience, and areas of expertise..."
                  className="input-field"
                  style={{ resize: 'vertical' }}
                  required
                />
                <p style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '4px' }}>
                  {formData.experience.length} characters
                </p>
              </div>

              <div className="flex justify-between mt-6">
                <button type="button" onClick={() => setStep(1)} className="btn-secondary">
                  ← Back
                </button>
                <button type="button" onClick={() => {
                  if (!formData.qualification || !formData.experience || formData.experience.length < 50) {
                    toast.error('Please fill in qualification and experience (at least 50 characters)');
                    return;
                  }
                  setStep(3);
                }} className="btn-primary">
                  Next: Portfolio →
                </button>
              </div>
            </div>
          )}

          {/* ======= STEP 3: Portfolio & Documents ======= */}
          {step === 3 && (
            <div className="lib-card animate-fade-in" style={{ padding: '2rem' }}>
              <h2 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '1.5rem' }}>
                📁 Portfolio &amp; Documents
              </h2>

              <div className="mb-5">
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Portfolio / Personal Website / LinkedIn
                </label>
                <input name="portfolio" value={formData.portfolio} onChange={handleChange}
                  placeholder="https://yourportfolio.com or LinkedIn URL"
                  className="input-field" />
              </div>

              <div className="mb-5">
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Previous Publications / Works
                </label>
                <textarea
                  name="previousPublications"
                  value={formData.previousPublications}
                  onChange={handleChange}
                  rows={4}
                  placeholder="List your key publications, books, articles, or research works... (include titles, journals, years)"
                  className="input-field"
                  style={{ resize: 'vertical' }}
                />
              </div>

              {/* Document Upload */}
              <div className="mb-6">
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Supporting Document
                  <span style={{ color: 'var(--text-dim)', fontWeight: 400 }}> (CV, degree certificate, ID) — optional</span>
                </label>
                <div
                  onClick={() => document_input.click()}
                  style={{
                    border: '2px dashed var(--border-secondary)',
                    borderRadius: '12px',
                    padding: '1.5rem',
                    textAlign: 'center',
                    cursor: 'pointer',
                    background: 'var(--bg-primary)',
                    transition: 'all 0.2s ease',
                  }}>
                  {document ? (
                    <div>
                      <div className="text-3xl mb-1">📎</div>
                      <p style={{ color: 'var(--accent-primary)', fontWeight: 600, fontSize: '0.875rem' }}>{document.name}</p>
                      <button type="button" onClick={(e) => { e.stopPropagation(); setDocument(null); }}
                        style={{ marginTop: '6px', fontSize: '0.75rem', color: '#c62828', textDecoration: 'underline' }}>
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div className="text-3xl mb-1">📂</div>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Click to upload document</p>
                      <p style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>PDF, DOC, JPG, PNG (max 10MB)</p>
                    </div>
                  )}
                </div>
                <input
                  id="document_input"
                  type="file"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  style={{ display: 'none' }}
                  onChange={(e) => setDocument(e.target.files[0])}
                />
              </div>

              {/* Review Summary */}
              <div className="p-4 rounded-xl mb-6" style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-primary)' }}>
                <h3 style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '0.75rem' }}>
                  📋 Application Summary
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Name', value: formData.name },
                    { label: 'Email', value: formData.email },
                    { label: 'Qualification', value: formData.qualification },
                    { label: 'Specialization', value: formData.specialization || '—' },
                    { label: 'Institution', value: formData.institution || '—' },
                  ].map(({ label, value }) => (
                    <div key={label}>
                      <dt style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>{label}</dt>
                      <dd style={{ fontSize: '0.82rem', color: 'var(--text-primary)', fontWeight: 500 }}>{value}</dd>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-between">
                <button type="button" onClick={() => setStep(2)} className="btn-secondary">
                  ← Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary"
                  style={{ padding: '0.8rem 2rem', opacity: loading ? 0.6 : 1 }}>
                  {loading ? (
                    <><div className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px', borderTopColor: 'white' }}></div> Submitting...</>
                  ) : (
                    <>✅ Submit Application</>
                  )}
                </button>
              </div>
            </div>
          )}
        </form>

        {/* Already a researcher? */}
        {user?.role === 'researcher' && (
          <div className="lib-card mt-6 text-center" style={{ padding: '1.5rem' }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              ✅ You are already a verified researcher. <Link to="/upload">Upload a document</Link> directly.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ApplyAuthor;
