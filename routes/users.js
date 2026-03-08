const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/users/profile
// @desc    Get user profile
// @access  Private
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', auth, [
  body('name').optional().trim().isLength({ min: 2 }),
  body('phone').optional().trim(),
  body('bio').optional().trim().isLength({ max: 500 }),
  body('location.address').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const allowedFields = [
      'name', 'phone', 'bio', 'location', 'skills',
      'certifications', 'portfolio', 'avatar'
    ];

    const updates = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/users/:id
// @desc    Get public user profile
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select(
      'name avatar rating totalRatings totalMissions level skills bio portfolio certifications location isVerified isPremium'
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/users/favorites/:id
// @desc    Add/remove favorite prestataire
// @access  Private
router.post('/favorites/:id', auth, async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    const isFavorite = req.user.favorites.includes(req.params.id);

    if (isFavorite) {
      // Remove from favorites
      req.user.favorites = req.user.favorites.filter(
        id => id.toString() !== req.params.id
      );
    } else {
      // Add to favorites
      req.user.favorites.push(req.params.id);
    }

    await req.user.save();

    res.json({
      isFavorite: !isFavorite,
      message: isFavorite ? 'Removed from favorites' : 'Added to favorites'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/users/favorites
// @desc    Get user's favorites
// @access  Private
router.get('/favorites/list', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('favorites', 'name avatar rating skills');
    res.json(user.favorites);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/users/rate
// @desc    Rate a user
// @access  Private
router.post('/rate', auth, [
  body('targetUserId').isMongoId(),
  body('projectId').isMongoId(),
  body('rating.quality').isInt({ min: 1, max: 5 }),
  body('rating.punctuality').isInt({ min: 1, max: 5 }),
  body('rating.communication').isInt({ min: 1, max: 5 }),
  body('comment').optional().trim().isLength({ max: 500 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { targetUserId, projectId, rating, comment, tip = 0 } = req.body;

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check if user can rate
    const canRate = project.client.toString() === req.user._id.toString() ||
                    project.assignedTo?.toString() === req.user._id.toString();

    if (!canRate) {
      return res.status(403).json({ error: 'Not authorized to rate this user' });
    }

    // Check if already rated
    const existingReview = project.reviews.find(
      review => review.from.toString() === req.user._id.toString() &&
                review.to.toString() === targetUserId
    );

    if (existingReview) {
      return res.status(400).json({ error: 'Already rated this user for this project' });
    }

    // Add review
    const review = {
      from: req.user._id,
      to: targetUserId,
      rating,
      comment,
      tip
    };

    project.reviews.push(review);

    // Update user's rating
    const targetUser = await User.findById(targetUserId);
    const averageRating = (rating.quality + rating.punctuality + rating.communication) / 3;
    targetUser.updateRating(averageRating);
    await targetUser.save();

    await project.save();

    res.json({ message: 'Rating submitted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;