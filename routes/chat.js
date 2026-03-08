const express = require('express');
const Message = require('../models/Message');
const Project = require('../models/Project');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/chat/:projectId
// @desc    Get chat messages for a project
// @access  Private
router.get('/:projectId', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check if user is part of the project
    const isClient = project.client.toString() === req.user._id.toString();
    const isAssigned = project.assignedTo?.toString() === req.user._id.toString();

    if (!isClient && !isAssigned) {
      return res.status(403).json({ error: 'Not authorized to view this chat' });
    }

    const messages = await Message.find({ chatId: req.params.projectId })
      .populate('sender', 'name avatar')
      .sort({ timestamp: 1 });

    res.json(messages);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/chat/:projectId
// @desc    Send message (handled by Socket.io, but REST endpoint for backup)
// @access  Private
router.post('/:projectId', auth, async (req, res) => {
  try {
    const { content, type = 'text' } = req.body;

    const project = await Project.findById(req.params.projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check if user is part of the project
    const isClient = project.client.toString() === req.user._id.toString();
    const isAssigned = project.assignedTo?.toString() === req.user._id.toString();

    if (!isClient && !isAssigned) {
      return res.status(403).json({ error: 'Not authorized to send messages in this chat' });
    }

    const message = new Message({
      chatId: req.params.projectId,
      sender: req.user._id,
      content,
      type
    });

    await message.save();
    await message.populate('sender', 'name avatar');

    res.status(201).json(message);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/chat/conversations
// @desc    Get user's conversations
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    let projects = [];

    if (req.user.role === 'client') {
      projects = await Project.find({
        client: req.user._id,
        status: { $in: ['in_progress', 'completed'] }
      }).populate('assignedTo', 'name avatar');
    } else {
      projects = await Project.find({
        assignedTo: req.user._id,
        status: { $in: ['in_progress', 'completed'] }
      }).populate('client', 'name avatar');
    }

    const conversations = await Promise.all(
      projects.map(async (project) => {
        const lastMessage = await Message.findOne({ chatId: project._id })
          .populate('sender', 'name')
          .sort({ timestamp: -1 });

        const unreadCount = await Message.countDocuments({
          chatId: project._id,
          sender: { $ne: req.user._id },
          readBy: { $ne: req.user._id }
        });

        return {
          projectId: project._id,
          projectTitle: project.title,
          otherUser: req.user.role === 'client' ? project.assignedTo : project.client,
          lastMessage: lastMessage ? {
            content: lastMessage.content,
            timestamp: lastMessage.timestamp,
            sender: lastMessage.sender.name
          } : null,
          unreadCount
        };
      })
    );

    res.json(conversations);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;