const AuthorApplication = require('../models/AuthorApplication');
const User = require('../models/User');

// @desc    Submit author/researcher application
// @route   POST /api/author-applications
// @access  Public (or logged-in user)
exports.submitApplication = async (req, res) => {
  try {
    const {
      name, email, phone, qualification, specialization,
      institution, experience, portfolio, previousPublications,
    } = req.body;

    if (!name || !email || !qualification || !experience) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, qualification, and experience are required',
      });
    }

    // Check for duplicate pending application from same email
    const existing = await AuthorApplication.findOne({
      email: email.toLowerCase(),
      status: { $in: ['pending', 'under_review', 'approved'] },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: existing.status === 'approved'
          ? 'An approved application already exists for this email'
          : 'An application is already pending for this email. Please wait for review.',
      });
    }

    const application = await AuthorApplication.create({
      userId: req.user?.id || undefined,
      name,
      email: email.toLowerCase(),
      phone,
      qualification,
      specialization,
      institution,
      experience,
      portfolio,
      previousPublications,
      documentPath: req.file ? `/uploads/applications/${req.file.filename}` : undefined,
      documentOriginalName: req.file ? req.file.originalname : undefined,
    });

    res.status(201).json({
      success: true,
      data: application,
      message: 'Application submitted successfully! We will review it and get back to you within 3-5 business days.',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all applications (admin)
// @route   GET /api/author-applications
// @access  Private (Admin)
exports.getApplications = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status && status !== 'all') query.status = status;

    const applications = await AuthorApplication.find(query)
      .populate('userId', 'name email role')
      .populate('reviewedBy', 'name email')
      .sort({ submittedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await AuthorApplication.countDocuments(query);

    res.status(200).json({
      success: true,
      data: applications,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single application
// @route   GET /api/author-applications/:id
// @access  Private (Admin)
exports.getApplication = async (req, res) => {
  try {
    const application = await AuthorApplication.findById(req.params.id)
      .populate('userId', 'name email role')
      .populate('reviewedBy', 'name email');

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    res.status(200).json({ success: true, data: application });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Approve application
// @route   PUT /api/author-applications/:id/approve
// @access  Private (Admin)
exports.approveApplication = async (req, res) => {
  try {
    const { notes } = req.body;
    const application = await AuthorApplication.findById(req.params.id);

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    application.status = 'approved';
    application.reviewedBy = req.user.id;
    application.reviewedAt = new Date();
    application.adminNotes = notes || '';
    application.updatedAt = new Date();
    await application.save();

    // If there's a linked User account, upgrade their role to researcher
    if (application.userId) {
      await User.findByIdAndUpdate(application.userId, {
        role: 'researcher',
        verificationStatus: 'verified',
        institution: application.institution,
        biography: application.experience,
      });
    } else {
      // Try to find by email
      const user = await User.findOne({ email: application.email });
      if (user) {
        await User.findByIdAndUpdate(user._id, {
          role: 'researcher',
          verificationStatus: 'verified',
          institution: application.institution,
        });
      }
    }

    res.status(200).json({
      success: true,
      data: application,
      message: 'Application approved. User role updated to Researcher.',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reject application
// @route   PUT /api/author-applications/:id/reject
// @access  Private (Admin)
exports.rejectApplication = async (req, res) => {
  try {
    const { reason, notes } = req.body;
    const application = await AuthorApplication.findById(req.params.id);

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    application.status = 'rejected';
    application.reviewedBy = req.user.id;
    application.reviewedAt = new Date();
    application.rejectionReason = reason || 'Does not meet current requirements';
    application.adminNotes = notes || '';
    application.updatedAt = new Date();
    await application.save();

    res.status(200).json({
      success: true,
      data: application,
      message: 'Application rejected.',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get my application status (for logged-in user)
// @route   GET /api/author-applications/my-status
// @access  Private
exports.getMyApplicationStatus = async (req, res) => {
  try {
    const application = await AuthorApplication.findOne({
      $or: [
        { userId: req.user.id },
        { email: req.user.email },
      ],
    }).sort({ submittedAt: -1 });

    if (!application) {
      return res.status(404).json({ success: false, message: 'No application found' });
    }

    res.status(200).json({ success: true, data: application });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
