const Document = require('../models/Document');
const User = require('../models/User');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

// @desc    Upload document
// @route   POST /api/documents/upload
// @access  Private (Admin only)
exports.uploadDocument = async (req, res) => {
  try {
    // Support both single file (req.file) and multi-field (req.files)
    const pdfFile = req.file || (req.files && req.files['file'] && req.files['file'][0]);
    const coverFile = req.files && req.files['coverImage'] && req.files['coverImage'][0];

    if (!pdfFile) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a PDF file',
      });
    }

    const {
      title, description, author, category, tags, publisher,
      publicationDate, doi, isbn, documentType, abstract, keywords,
    } = req.body;

    // Determine status based on user role
    let status = 'pending';
    let approvalStatus = 'pending';
    
    if (req.user.role === 'admin') {
      status = 'published';
      approvalStatus = 'approved';
    } else if (req.user.role === 'researcher') {
      status = 'pending_approval';
      approvalStatus = 'pending';
    } else {
      status = 'pending_approval';
      approvalStatus = 'pending';
    }

    // Build cover image URL if uploaded
    const coverImageUrl = coverFile ? `/uploads/covers/${coverFile.filename}` : undefined;

    // Create document record
    const document = await Document.create({
      title: title || pdfFile.originalname,
      description,
      abstract: abstract || undefined,
      author,
      category,
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      keywords: keywords ? keywords.split(',').map(k => k.trim()) : [],
      documentType: documentType || 'article',
      coverImage: coverImageUrl,
      fileUrl: `/uploads/${pdfFile.filename}`,
      fileName: pdfFile.originalname,
      fileSize: pdfFile.size,
      uploadedBy: req.user.id,
      status,
      approvalStatus,
      metadata: {
        publisher: publisher || undefined,
        publicationDate: publicationDate ? new Date(publicationDate) : undefined,
        doi: doi || undefined,
        isbn: isbn || undefined,
      },
    });

    // Send to AI service for processing
    try {
      const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
      const filePath = pdfFile.path;
      
      const FormData = require('form-data');
      const formData = new FormData();
      formData.append('file', fs.createReadStream(filePath), {
        filename: pdfFile.originalname,
        contentType: 'application/pdf',
      });
      formData.append('documentId', document._id.toString());

      const response = await axios.post(`${aiServiceUrl}/api/ai/process-document`, formData, {
        headers: {
          ...formData.getHeaders(),
        },
        timeout: 60000, // Increased timeout for deep AI extraction
      });

      if (response.data && response.data.metadata) {
        const meta = response.data.metadata;
        if (meta.title) document.title = meta.title;
        if (meta.abstract) document.abstract = meta.abstract;
        if (meta.introduction) document.summary = meta.introduction;
        if (meta.keywords) document.keywords = meta.keywords;
        if (meta.category) document.category = meta.category;
      }

      document.status = status === 'published' ? 'published' : 'processed';
      await document.save();
    } catch (aiError) {
      console.error('AI processing error:', aiError.message);
      // Document is still saved, but processing failed
    }

    res.status(201).json({
      success: true,
      data: document,
      message: req.user.role === 'admin'
        ? 'Document uploaded and published successfully!'
        : 'Document uploaded and submitted for review.',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get all documents
// @route   GET /api/documents
// @access  Private
exports.getDocuments = async (req, res) => {
  try {
    const { page = 1, limit = 10, category, search, sort } = req.query;
    const query = { status: 'published' };

    if (category) {
      query.category = category;
    }

    if (search) {
      query.$text = { $search: search };
    }

    // Determine sort order
    let sortOptions = { createdAt: -1 }; // Default: most recent
    if (sort === 'views') {
      sortOptions = { viewCount: -1 };
    } else if (sort === 'downloads') {
      sortOptions = { downloadCount: -1 };
    } else if (sort === 'recent') {
      sortOptions = { createdAt: -1 };
    }

    const documents = await Document.find(query)
      .populate('uploadedBy', 'name email')
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Document.countDocuments(query);

    res.status(200).json({
      success: true,
      data: documents,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get single document
// @route   GET /api/documents/:id
// @access  Private
exports.getDocument = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id)
      .populate('uploadedBy', 'name email');

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
      });
    }

    // Increment view count
    document.viewCount += 1;
    await document.save();

    // Track user view history if authenticated
    if (req.user && req.user.id) {
      try {
        await User.findByIdAndUpdate(req.user.id, {
          $push: {
            viewHistory: {
              documentId: document._id,
              timestamp: new Date(),
            },
          },
        });
      } catch (historyError) {
        console.error('Error saving view history:', historyError);
      }
    }

    res.status(200).json({
      success: true,
      data: document,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Semantic search
// @route   POST /api/documents/search or /api/documents/articles/search
// @access  Private or Public
exports.semanticSearch = async (req, res) => {
  try {
    const { query } = req.body;

    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a search query',
      });
    }

    // Call AI service for semantic search
    const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
    
    try {
      const response = await axios.post(`${aiServiceUrl}/api/ai/semantic-search`, {
        query,
        userId: req.user?.id || null, // Optional user ID for public searches
      });

      // Get document IDs from AI service
      const documentIds = response.data.documentIds || [];
      
      // Fetch documents from MongoDB
      const documents = await Document.find({
        _id: { $in: documentIds },
        status: 'published',
      }).populate('uploadedBy', 'name email');

      // Save search history only if user is authenticated
      if (req.user && req.user.id) {
        try {
          await User.findByIdAndUpdate(req.user.id, {
            $push: {
              searchHistory: {
                query,
                timestamp: new Date(),
              },
            },
          });
        } catch (historyError) {
          // Don't fail the request if history save fails
          console.error('Error saving search history:', historyError);
        }
      }

      res.status(200).json({
        success: true,
        data: documents,
        query,
      });
    } catch (aiError) {
      // Fallback to keyword search
      const documents = await Document.find({
        $text: { $search: query },
        status: 'published',
      })
        .populate('uploadedBy', 'name email')
        .limit(20);

      res.status(200).json({
        success: true,
        data: documents,
        query,
        fallback: true,
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get recommendations
// @route   GET /api/documents/recommendations
// @access  Private
exports.getRecommendations = async (req, res) => {
  try {
    const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
    
    try {
      const response = await axios.get(`${aiServiceUrl}/api/ai/recommendations`, {
        params: {
          userId: req.user.id,
        },
      });

      const documentIds = response.data.documentIds || [];
      const documents = await Document.find({
        _id: { $in: documentIds },
        status: 'published',
      }).populate('uploadedBy', 'name email');

      res.status(200).json({
        success: true,
        data: documents,
      });
    } catch (aiError) {
      // Fallback to recent documents
      const documents = await Document.find({ status: 'published' })
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('uploadedBy', 'name email');

      res.status(200).json({
        success: true,
        data: documents,
        fallback: true,
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get pending documents for approval
// @route   GET /api/documents/pending
// @access  Private (Admin only)
exports.getPendingDocuments = async (req, res) => {
  try {
    const documents = await Document.find({
      status: 'pending_approval',
      approvalStatus: 'pending',
    })
      .populate('uploadedBy', 'name email role')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: documents,
      count: documents.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Approve document
// @route   POST /api/documents/:id/approve
// @access  Private (Admin only)
exports.approveDocument = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
      });
    }

    document.status = 'published';
    document.approvalStatus = 'approved';
    document.approvedBy = req.user.id;
    document.approvedAt = new Date();
    await document.save();

    res.status(200).json({
      success: true,
      data: document,
      message: 'Document approved and published',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Reject document
// @route   POST /api/documents/:id/reject
// @access  Private (Admin only)
exports.rejectDocument = async (req, res) => {
  try {
    const { reason } = req.body;
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
      });
    }

    document.status = 'rejected';
    document.approvalStatus = 'rejected';
    document.rejectionReason = reason || 'No reason provided';
    await document.save();

    res.status(200).json({
      success: true,
      data: document,
      message: 'Document rejected',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get trending documents (by views)
// @route   GET /api/documents/trending
// @access  Public
exports.getTrendingDocuments = async (req, res) => {
  try {
    const { limit = 10, category } = req.query;
    const query = { status: 'published' };
    if (category) query.category = category;

    const documents = await Document.find(query)
      .sort({ viewCount: -1, downloadCount: -1 })
      .limit(parseInt(limit))
      .populate('uploadedBy', 'name email');

    res.status(200).json({ success: true, data: documents });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get books / research papers
// @route   GET /api/documents/books
// @access  Public
exports.getBooks = async (req, res) => {
  try {
    const { limit = 12, page = 1, category, sort = 'recent' } = req.query;
    const query = { status: 'published' };
    if (category) query.category = category;

    let sortOptions = { createdAt: -1 };
    if (sort === 'views') sortOptions = { viewCount: -1 };
    else if (sort === 'downloads') sortOptions = { downloadCount: -1 };

    const documents = await Document.find(query)
      .sort(sortOptions)
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .populate('uploadedBy', 'name email');

    const total = await Document.countDocuments(query);

    res.status(200).json({
      success: true,
      data: documents,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Increment download count and return file info
// @route   POST /api/documents/:id/download
// @access  Private
exports.downloadDocument = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }

    document.downloadCount = (document.downloadCount || 0) + 1;
    await document.save();

    // Track user download history if authenticated
    if (req.user && req.user.id) {
      try {
        await User.findByIdAndUpdate(req.user.id, {
          $push: {
            downloadHistory: {
              documentId: document._id,
              timestamp: new Date(),
            },
          },
        });
      } catch (historyError) {
        console.error('Error saving download history:', historyError);
      }
    }

    const filePath = path.join(__dirname, '../../', document.fileUrl);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'File not found on server' });
    }

    res.download(filePath, document.fileName || `document-${document._id}.pdf`, (err) => {
      if (err) {
        console.error('Download error:', err);
        // If download fails after headers were sent, we can't do much
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

