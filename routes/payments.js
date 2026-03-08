const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Project = require('../models/Project');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/payments/create-payment-intent
// @desc    Create Stripe payment intent
// @access  Private
router.post('/create-payment-intent', auth, async (req, res) => {
  try {
    const { projectId, amount } = req.body;

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    if (project.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    // Create payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount * 100, // Convert to cents
      currency: 'eur',
      metadata: {
        projectId: project._id.toString(),
        clientId: req.user._id.toString()
      }
    });

    // Save payment intent ID to project
    project.stripePaymentIntentId = paymentIntent.id;
    await project.save();

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Payment creation failed' });
  }
});

// @route   POST /api/payments/deposit
// @desc    Create deposit payment intent
// @access  Private
router.post('/deposit', auth, async (req, res) => {
  try {
    const { projectId } = req.body;

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    if (!project.depositRequired) {
      return res.status(400).json({ error: 'Deposit not required for this project' });
    }

    const depositAmount = project.depositAmount || (project.finalPrice * 0.1); // 10% deposit

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(depositAmount * 100),
      currency: 'eur',
      metadata: {
        projectId: project._id.toString(),
        type: 'deposit'
      }
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      amount: depositAmount
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Deposit payment creation failed' });
  }
});

// @route   POST /api/payments/webhook
// @desc    Stripe webhook handler
// @access  Public
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err) {
    console.log(`Webhook signature verification failed.`, err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object;
        const projectId = paymentIntent.metadata.projectId;

        const project = await Project.findById(projectId);
        if (project) {
          if (paymentIntent.metadata.type === 'deposit') {
            project.depositPaid = true;
            project.addTimelineEntry('deposit_paid', 'Deposit paid');
          } else {
            project.paymentStatus = 'paid';
            project.addTimelineEntry('payment_completed', 'Payment completed');
          }
          await project.save();
        }
        break;

      case 'payment_intent.payment_failed':
        // Handle failed payment
        console.log('Payment failed:', event.data.object.id);
        break;

      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Webhook processing error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// @route   POST /api/payments/payout
// @desc    Create payout to prestataire
// @access  Private (Admin only)
router.post('/payout', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { prestataireId, amount } = req.body;

    const prestataire = await User.findById(prestataireId);
    if (!prestataire) {
      return res.status(404).json({ error: 'Prestataire not found' });
    }

    // In a real app, you'd have Stripe Connect accounts
    // For now, just update balance
    prestataire.balance += amount;
    await prestataire.save();

    res.json({ message: 'Payout processed successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Payout failed' });
  }
});

// @route   POST /api/payments/refund
// @desc    Process refund
// @access  Private
router.post('/refund', auth, async (req, res) => {
  try {
    const { projectId, amount, reason } = req.body;

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    if (!project.stripePaymentIntentId) {
      return res.status(400).json({ error: 'No payment to refund' });
    }

    const refund = await stripe.refunds.create({
      payment_intent: project.stripePaymentIntentId,
      amount: amount * 100,
      reason: reason || 'requested_by_customer'
    });

    project.paymentStatus = 'refunded';
    project.addTimelineEntry('refunded', `Refunded ${amount}€`);
    await project.save();

    res.json({ refundId: refund.id });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Refund failed' });
  }
});

module.exports = router;