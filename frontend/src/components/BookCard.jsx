import { Link } from 'react-router-dom';

// Cover gradient palettes based on category
const COVER_GRADIENTS = {
  technology: 'linear-gradient(135deg, #1565c0 0%, #0288d1 100%)',
  science: 'linear-gradient(135deg, #1b5e20 0%, #2e7d32 100%)',
  medicine: 'linear-gradient(135deg, #b71c1c 0%, #c62828 100%)',
  history: 'linear-gradient(135deg, #4a148c 0%, #6a1b9a 100%)',
  literature: 'linear-gradient(135deg, #e65100 0%, #f57c00 100%)',
  economics: 'linear-gradient(135deg, #1a237e 0%, #283593 100%)',
  philosophy: 'linear-gradient(135deg, #37474f 0%, #546e7a 100%)',
  default: 'linear-gradient(135deg, #1565c0 0%, #7b1fa2 100%)',
};

const CATEGORY_ICONS = {
  technology: '💻',
  science: '🔬',
  medicine: '🏥',
  history: '📜',
  literature: '📖',
  economics: '📊',
  philosophy: '🤔',
  default: '📚',
};

const BookCard = ({
  document,
  size = 'md',   // 'sm' | 'md' | 'lg'
  showCategory = true,
  showAuthor = true,
  showStats = false,
  linkPrefix = '/articles',
}) => {
  if (!document) return null;

  const category = (document.category || 'default').toLowerCase();
  const gradient = COVER_GRADIENTS[category] || COVER_GRADIENTS.default;
  const icon = CATEGORY_ICONS[category] || CATEGORY_ICONS.default;

  const dimensions = {
    sm: { width: '140px', height: '195px', titleSize: '0.8rem', padding: '0.6rem' },
    md: { width: '170px', height: '240px', titleSize: '0.88rem', padding: '0.85rem' },
    lg: { width: '200px', height: '285px', titleSize: '1rem', padding: '1rem' },
  };

  const dim = dimensions[size] || dimensions.md;

  const formatDate = (date) => {
    if (!date) return '';
    return new Date(date).getFullYear();
  };

  return (
    <Link
      to={`${linkPrefix}/${document._id}`}
      className="book-card"
      style={{
        width: dim.width,
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Cover Image */}
      <div
        style={{
          height: dim.height,
          background: document.coverImage ? undefined : gradient,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {document.coverImage ? (
          <img
            src={document.coverImage}
            alt={document.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <div className="book-cover-placeholder" style={{ background: gradient }}>
            <span style={{ fontSize: size === 'sm' ? '2.5rem' : '3.5rem' }}>{icon}</span>
            <span
              style={{
                color: 'rgba(255,255,255,0.7)',
                fontSize: '0.65rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '2px',
                marginTop: '8px',
                textAlign: 'center',
                padding: '0 10px',
              }}
            >
              {document.category || 'Library'}
            </span>
          </div>
        )}

        {/* Overlay stats on hover */}
        {showStats && (
          <div
            className="absolute inset-0 flex items-end"
            style={{
              background: 'linear-gradient(transparent 50%, rgba(0,0,0,0.7) 100%)',
            }}
          >
            <div className="flex gap-3 p-2 w-full">
              <span style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.7rem' }}>
                👁 {document.viewCount || 0}
              </span>
              <span style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.7rem' }}>
                ⬇ {document.downloadCount || 0}
              </span>
            </div>
          </div>
        )}

        {/* Category Badge */}
        {showCategory && document.category && (
          <div className="absolute top-2 left-2">
            <span
              style={{
                background: 'rgba(255,255,255,0.92)',
                color: 'var(--accent-primary)',
                fontSize: '0.62rem',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '20px',
                display: 'inline-block',
              }}
            >
              {document.category}
            </span>
          </div>
        )}
      </div>

      {/* Card Info */}
      <div
        style={{
          padding: dim.padding,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          background: '#fff',
        }}
      >
        <h3
          className="line-clamp-2"
          style={{
            fontSize: dim.titleSize,
            fontWeight: 700,
            color: 'var(--text-primary)',
            fontFamily: 'Outfit, sans-serif',
            lineHeight: 1.3,
            margin: 0,
          }}
        >
          {document.title}
        </h3>
        {showAuthor && document.author && (
          <p
            className="line-clamp-1"
            style={{
              fontSize: '0.75rem',
              color: 'var(--text-muted)',
              margin: 0,
            }}
          >
            {document.author}
          </p>
        )}
        {document.metadata?.publicationDate && (
          <p style={{ fontSize: '0.68rem', color: 'var(--text-dim)', margin: 0 }}>
            {formatDate(document.metadata.publicationDate)}
          </p>
        )}
      </div>
    </Link>
  );
};

export default BookCard;
