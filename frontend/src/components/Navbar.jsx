import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import FloatingChat from './FloatingChat';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const { user, logout, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
    setShowUserMenu(false);
  };

  const isActive = (path) =>
    location.pathname === path || (path !== '/' && location.pathname.startsWith(path));

  if (loading) return null;

  return (
    <>
      {/* Top Strip */}
      <div className="navbar-top-strip">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-6">
              <span className="flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"/>
                  <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"/>
                </svg>
                intellilib@digitallibrary.edu
              </span>
              <span className="hidden sm:flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd"/>
                </svg>
                Mon–Fri: 8:00 AM – 8:00 PM
              </span>
            </div>
            <div className="flex items-center gap-4">
              {user ? (
                <span className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-bold"
                    style={{ background: 'rgba(255,255,255,0.2)' }}>
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  <span>{user.name}</span>
                  <span className="px-1.5 py-0.5 rounded text-xs font-semibold capitalize"
                    style={{ background: 'rgba(255,255,255,0.2)' }}>
                    {user.role}
                  </span>
                </span>
              ) : (
                <Link to="/register" className="hover:text-white transition-colors">
                  Apply as Author/Researcher →
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <nav className="navbar-main sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-10 flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #1565c0, #0288d1)', borderRadius: '10px' }}>
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z"/>
                </svg>
              </div>
              <span className="font-bold text-xl tracking-tight transition-all duration-300 group-hover:opacity-80"
                style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--accent-primary)' }}>
                IntelliLib
              </span>
            </Link>

            {/* Main Nav Links — Desktop */}
            <div className="hidden md:flex items-center gap-1">
              <Link to="/" className={`navbar-link ${isActive('/') && location.pathname === '/' ? 'active' : ''}`}>
                Home
              </Link>
              <Link to="/articles" className={`navbar-link ${isActive('/articles') ? 'active' : ''}`}>
                Articles
              </Link>
              <Link to="/authors" className={`navbar-link ${isActive('/authors') ? 'active' : ''}`}>
                Authors
              </Link>
              <Link to="/ai-chat" className={`navbar-link flex items-center gap-1.5 ${isActive('/ai-chat') ? 'active' : ''}`}>
                AI Assistant
                <span className="ai-badge" style={{ fontSize: '0.6rem', padding: '1px 6px' }}>AI</span>
              </Link>
              {user && (
                <Link to="/dashboard" className={`navbar-link ${isActive('/dashboard') ? 'active' : ''}`}>
                  Dashboard
                </Link>
              )}
              {!user && (
                <Link to="/apply-author" className={`navbar-link ${isActive('/apply-author') ? 'active' : ''}`}>
                  Apply as Author
                </Link>
              )}
            </div>

            {/* Right Icons + Auth */}
            <div className="hidden md:flex items-center gap-2">
              {/* Bookmark Icon */}
              <button className="navbar-icon-btn" title="Saved Documents">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                    d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"/>
                </svg>
              </button>

              {/* Messages Icon */}
              <button className="navbar-icon-btn" title="Messages">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
                </svg>
              </button>

              {user ? (
                <div className="flex items-center gap-3 pl-3 border-l" style={{ borderColor: 'var(--border-primary)' }}>
                  {user.role === 'admin' && (
                    <Link to="/admin/approval"
                      className="navbar-link flex items-center gap-1.5 text-orange-600 font-semibold">
                      <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse"></span>
                      Admin
                    </Link>
                  )}
                  {(user.role === 'admin' || user.role === 'researcher') && (
                    <Link to="/upload" className="btn-primary text-sm py-2 px-4">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>
                      </svg>
                      Upload
                    </Link>
                  )}
                  <div className="relative">
                    <button
                      onClick={() => setShowUserMenu(!showUserMenu)}
                      className="flex items-center gap-2 rounded-lg px-3 py-1.5 hover:bg-blue-50 transition-all"
                    >
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold"
                        style={{ background: 'linear-gradient(135deg, #1565c0, #0288d1)' }}>
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
                      </svg>
                    </button>
                    {showUserMenu && (
                      <div className="absolute right-0 mt-2 w-48 bg-white border rounded-xl shadow-lg py-1 animate-slide-down"
                        style={{ borderColor: 'var(--border-primary)', zIndex: 100 }}>
                        <div className="px-4 py-2 border-b" style={{ borderColor: 'var(--border-primary)' }}>
                          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{user.name}</p>
                          <p className="text-xs capitalize" style={{ color: 'var(--text-muted)' }}>{user.role}</p>
                        </div>
                        <Link to="/dashboard"
                          className="block px-4 py-2 text-sm transition-colors hover:bg-blue-50"
                          style={{ color: 'var(--text-secondary)' }}
                          onClick={() => setShowUserMenu(false)}>
                          My Dashboard
                        </Link>
                        <Link to="/ai-dashboard"
                          className="block px-4 py-2 text-sm transition-colors hover:bg-blue-50"
                          style={{ color: 'var(--text-secondary)' }}
                          onClick={() => setShowUserMenu(false)}>
                          AI Hub
                        </Link>
                        {user.role === 'admin' && (
                          <Link to="/admin/verifications"
                            className="block px-4 py-2 text-sm transition-colors hover:bg-blue-50"
                            style={{ color: 'var(--text-secondary)' }}
                            onClick={() => setShowUserMenu(false)}>
                            Manage Verifications
                          </Link>
                        )}
                        <button
                          onClick={handleLogout}
                          className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors border-t mt-1"
                          style={{ borderColor: 'var(--border-primary)' }}>
                          Sign Out
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 pl-3 border-l" style={{ borderColor: 'var(--border-primary)' }}>
                  <Link to="/login" className="navbar-link font-semibold">Login</Link>
                  <Link to="/register" className="btn-primary text-sm py-2 px-4">Get Started</Link>
                </div>
              )}
            </div>

            {/* Mobile Hamburger */}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="md:hidden navbar-icon-btn"
              style={{ width: 40, height: 40 }}>
              {!isOpen ? (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16"/>
                </svg>
              ) : (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="md:hidden border-t animate-slide-down"
            style={{ borderColor: 'var(--border-primary)', background: '#fff' }}>
            <div className="px-4 py-4 space-y-1">
              {[
                { to: '/', label: 'Home' },
                { to: '/articles', label: 'Articles' },
                { to: '/authors', label: 'Authors' },
                { to: '/ai-chat', label: 'AI Assistant' },
                { to: '/apply-author', label: 'Apply as Author' },
              ].map(({ to, label }) => (
                <Link
                  key={to}
                  to={to}
                  className={`block px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    isActive(to) ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'
                  }`}
                  onClick={() => setIsOpen(false)}>
                  {label}
                </Link>
              ))}
              {user && (
                <Link to="/dashboard" className="block px-4 py-2.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50"
                  onClick={() => setIsOpen(false)}>
                  Dashboard
                </Link>
              )}
              <div className="pt-3 mt-3 border-t" style={{ borderColor: 'var(--border-primary)' }}>
                {user ? (
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2.5 text-sm font-medium text-red-600 rounded-lg hover:bg-red-50">
                    Sign Out
                  </button>
                ) : (
                  <div className="flex gap-3">
                    <Link to="/login" className="flex-1 text-center py-2.5 rounded-lg border text-sm font-semibold"
                      style={{ borderColor: 'var(--accent-primary)', color: 'var(--accent-primary)' }}
                      onClick={() => setIsOpen(false)}>
                      Login
                    </Link>
                    <Link to="/register" className="flex-1 text-center py-2.5 rounded-lg text-sm font-semibold text-white"
                      style={{ background: 'var(--accent-primary)' }}
                      onClick={() => setIsOpen(false)}>
                      Register
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Floating Chat */}
      <FloatingChat />

      {/* Click outside to close user menu */}
      {showUserMenu && (
        <div className="fixed inset-0 z-40" onClick={() => setShowUserMenu(false)} />
      )}
    </>
  );
};

export default Navbar;
