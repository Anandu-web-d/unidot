const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/database');

const helmet = require('helmet');
const morgan = require('morgan');
const hpp = require('hpp');
const rateLimit = require('express-rate-limit');

// Load env vars
dotenv.config();

// Connect to database (non-blocking)
connectDB().catch(err => {
  console.error('Database connection failed, but server will continue');
});

const app = express();

// Security Middleware
app.use(helmet()); // Security headers
app.use(hpp()); // Prevent HTTP parameter pollution

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Rate Limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Apply rate limiter to AI and Upload routes
app.use('/api/ai', apiLimiter);
app.use('/api/documents/upload', apiLimiter);

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));


// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/documents', require('./routes/documentRoutes'));
app.use('/api/authors', require('./routes/authorRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));
app.use('/api/verification', require('./routes/verificationRoutes'));
app.use('/api/author-applications', require('./routes/authorApplicationRoutes'));


// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'IntelliLib API is running',
    timestamp: new Date().toISOString(),
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Server Error',
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`IntelliLib Backend running on port ${PORT}`);
});

