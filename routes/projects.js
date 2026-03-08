const express = require('express');
const { body, validationResult } = require('express-validator');
const Project = require('../models/Project');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/projects
// @desc    Get all projects with filters
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const {
      category,
      status = 'open',
      minBudget,
      maxBudget,
      location,
      page = 1,
      limit = 10
    } = req.query;

    const query = { status };

    if (category) query.category = category;
    if (minBudget || maxBudget) {
      query.budget = {};
      if (minBudget) query.budget.$gte = parseInt(minBudget);
      if (maxBudget) query.budget.$lte = parseInt(maxBudget);
    }

    const projects = await Project.find(query)
      .populate('client', 'name avatar rating')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Project.countDocuments(query);

    res.json({
      projects,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/projects/my
// @desc    Get user's projects
// @access  Private
router.get('/my', auth, async (req, res) => {
  try {
    const { status } = req.query;
    const query = {};

    if (req.user.role === 'client') {
      query.client = req.user._id;
    } else {
      query.assignedTo = req.user._id;
    }

    if (status) query.status = status;

    const projects = await Project.find(query)
      .populate('client', 'name avatar')
      .populate('assignedTo', 'name avatar rating')
      .sort({ createdAt: -1 });

    res.json(projects);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/projects
// @desc    Create new project
// @access  Private (Clients only)
router.post('/', auth, [
  body('title').trim().isLength({ min: 5 }).withMessage('Title must be at least 5 characters'),
  body('description').trim().isLength({ min: 20 }).withMessage('Description must be at least 20 characters'),
  body('category').isIn(['jardinage', 'bricolage', 'montage', 'renovation', 'entretien']),
  body('budget').isInt({ min: 10 }).withMessage('Budget must be at least 10€'),
  body('location.address').trim().notEmpty()
], async (req, res) => {
  try {
    if (req.user.role !== 'client') {
      return res.status(403).json({ error: 'Only clients can create projects' });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const project = new Project({
      ...req.body,
      client: req.user._id
    });

    await project.save();
    await project.populate('client', 'name avatar');

    res.status(201).json(project);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/projects/:id
// @desc    Get project by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('client', 'name avatar rating phone')
      .populate('assignedTo', 'name avatar rating phone')
      .populate('applications.prestataire', 'name avatar rating skills');

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json(project);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/projects/:id/apply
// @desc    Apply for project
// @access  Private (Prestataires only)
router.post('/:id/apply', auth, [
  body('message').optional().trim().isLength({ max: 500 }),
  body('price').optional().isInt({ min: 1 })
], async (req, res) => {
  try {
    if (req.user.role !== 'prestataire') {
      return res.status(403).json({ error: 'Only prestataires can apply for projects' });
    }

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    if (project.status !== 'open') {
      return res.status(400).json({ error: 'Project is not open for applications' });
    }

    // Check if already applied
    const alreadyApplied = project.applications.some(
      app => app.prestataire.toString() === req.user._id.toString()
    );

    if (alreadyApplied) {
      return res.status(400).json({ error: 'Already applied for this project' });
    }

    const application = {
      prestataire: req.user._id,
      message: req.body.message,
      price: req.body.price
    };

    project.applications.push(application);
    await project.save();

    res.json({ message: 'Application submitted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/projects/:id/assign
// @desc    Assign project to prestataire
// @access  Private (Client only)
router.post('/:id/assign', auth, [
  body('prestataireId').isMongoId()
], async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    if (project.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    if (project.status !== 'open') {
      return res.status(400).json({ error: 'Project is not open' });
    }

    const { prestataireId } = req.body;
    const application = project.applications.find(
      app => app.prestataire.toString() === prestataireId
    );

    if (!application) {
      return res.status(400).json({ error: 'Invalid prestataire' });
    }

    project.assignedTo = prestataireId;
    project.status = 'in_progress';
    project.finalPrice = application.price || project.budget;
    project.addTimelineEntry('assigned', `Assigned to prestataire`);

    await project.save();

    res.json({ message: 'Project assigned successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;