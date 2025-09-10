import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import Stripe from 'stripe';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// Initialize Stripe with secret key (with fallback to prevent initialization errors)
const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
if (!stripeSecretKey) {
  console.error('STRIPE_SECRET_KEY environment variable is not set');
}
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey) : null;

// Webhook endpoint secret for signature verification
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

// Define plan configurations
const PLANS = {
  monthly: {
    price_id: process.env.STRIPE_MONTHLY_PRICE_ID || 'price_monthly_default',
    name: 'Monthly Plan',
    amount: 2999, // $29.99 in cents
    interval: 'month'
  },
  yearly: {
    price_id: process.env.STRIPE_YEARLY_PRICE_ID || 'price_yearly_default',
    name: 'Yearly Plan',
    amount: 29999, // $299.99 in cents
    interval: 'year'
  }
};

// POST /checkout/session - Create Stripe checkout session
router.post('/checkout/session', async (req, res) => {
  try {
    const { store_id, plan_type } = req.body;

    // Validate required fields
    if (!store_id || !plan_type) {
      return res.status(400).json({
        error: 'Missing required fields',
        missing_fields: !store_id ? ['store_id'] : ['plan_type']
      });
    }

    // Validate plan type
    if (!PLANS[plan_type]) {
      return res.status(400).json({
        error: 'Invalid plan type',
        valid_plans: Object.keys(PLANS)
      });
    }

    // Verify store exists in Supabase
    const { data: storeData, error: storeError } = await supabase
      .from('store')
      .select('id, name')
      .eq('id', store_id)
      .single();

    if (storeError || !storeData) {
      return res.status(404).json({
        error: 'Store not found',
        message: `No store found with id: ${store_id}`
      });
    }

    console.log(`Creating checkout session for store: ${store_id}, plan: ${plan_type}`);

    const plan = PLANS[plan_type];
    
    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'subscription',
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `GrowthKins ${plan.name}`,
              description: `${plan.name} subscription for ${storeData.name || 'your store'}`
            },
            unit_amount: plan.amount,
            recurring: {
              interval: plan.interval
            }
          },
          quantity: 1
        }
      ],
      metadata: {
        store_id: store_id,
        plan_type: plan_type
      },
      success_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/cancel`,
      allow_promotion_codes: true,
      billing_address_collection: 'required'
    });

    console.log('Checkout session created:', session.id);

    res.json({
      checkout_url: session.url,
      session_id: session.id
    });

  } catch (error) {
    console.error('Error creating checkout session:', error);
    
    if (error.type === 'StripeCardError') {
      res.status(400).json({
        error: 'Payment error',
        message: error.message
      });
    } else if (error.type === 'StripeInvalidRequestError') {
      res.status(400).json({
        error: 'Invalid request to Stripe',
        message: error.message
      });
    } else {
      res.status(500).json({
        error: 'Internal server error',
        message: 'Failed to create checkout session'
      });
    }
  }
});

// POST /stripe/webhook - Handle Stripe webhook events
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  if (!stripe) {
    return res.status(500).json({
      error: 'Stripe not configured',
      message: 'STRIPE_SECRET_KEY environment variable is not set'
    });
  }

  const sig = req.headers['stripe-signature'];
  let event;

  try {
    // Verify webhook signature
    if (!webhookSecret) {
      console.error('Webhook secret not configured');
      return res.status(500).json({ error: 'Webhook secret not configured' });
    }

    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    console.log('Webhook event received:', event.type);

  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).json({ error: 'Webhook signature verification failed' });
  }

  try {
    // Handle the event
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutSessionCompleted(event.data.object);
        break;
        
      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object);
        break;
        
      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object);
        break;
        
      case 'invoice.payment_succeeded':
        await handlePaymentSucceeded(event.data.object);
        break;
        
      case 'invoice.payment_failed':
        await handlePaymentFailed(event.data.object);
        break;
        
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });

  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// Handle checkout session completed
async function handleCheckoutSessionCompleted(session) {
  console.log('Processing checkout.session.completed:', session.id);

  try {
    const store_id = session.metadata.store_id;
    const plan_type = session.metadata.plan_type;
    const stripe_customer_id = session.customer;
    const stripe_subscription_id = session.subscription;

    if (!store_id || !plan_type) {
      console.error('Missing metadata in checkout session:', session.metadata);
      return;
    }

    // Get subscription details from Stripe
    const subscription = await stripe.subscriptions.retrieve(stripe_subscription_id);
    
    const subscriptionData = {
      store_id,
      stripe_subscription_id,
      plan: plan_type,
      status: 'active',
      start_date: new Date(subscription.current_period_start * 1000).toISOString(),
      end_date: subscription.current_period_end ? new Date(subscription.current_period_end * 1000).toISOString() : null
    };

    // Save subscription to Supabase
    const { data, error } = await supabase
      .from('stripesubscription')
      .insert([subscriptionData])
      .select()
      .single();

    if (error) {
      console.error('Error saving subscription to Supabase:', error);
      return;
    }

    console.log('Subscription saved successfully:', data.id);

    // Update store status to active
    await supabase
      .from('store')
      .update({ status: 'active' })
      .eq('id', store_id);

  } catch (error) {
    console.error('Error handling checkout session completed:', error);
  }
}

// Handle subscription updated
async function handleSubscriptionUpdated(subscription) {
  console.log('Processing customer.subscription.updated:', subscription.id);

  try {
    const stripe_subscription_id = subscription.id;
    const status = subscription.status;
    const end_date = subscription.current_period_end ? 
      new Date(subscription.current_period_end * 1000).toISOString() : null;

    // Update subscription in Supabase
    const { data, error } = await supabase
      .from('stripesubscription')
      .update({
        status,
        end_date,
        updated_at: new Date().toISOString()
      })
      .eq('stripe_subscription_id', stripe_subscription_id)
      .select()
      .single();

    if (error) {
      console.error('Error updating subscription in Supabase:', error);
      return;
    }

    console.log('Subscription updated successfully:', data.id);

    // Update store status based on subscription status
    if (data.store_id) {
      const storeStatus = status === 'active' ? 'active' : 'inactive';
      await supabase
        .from('store')
        .update({ status: storeStatus })
        .eq('id', data.store_id);
    }

  } catch (error) {
    console.error('Error handling subscription updated:', error);
  }
}

// Handle subscription deleted
async function handleSubscriptionDeleted(subscription) {
  console.log('Processing customer.subscription.deleted:', subscription.id);

  try {
    const stripe_subscription_id = subscription.id;

    // Update subscription status to canceled
    const { data, error } = await supabase
      .from('stripesubscription')
      .update({
        status: 'canceled',
        end_date: new Date().toISOString()
      })
      .eq('stripe_subscription_id', stripe_subscription_id)
      .select()
      .single();

    if (error) {
      console.error('Error updating canceled subscription:', error);
      return;
    }

    console.log('Subscription canceled successfully:', data.id);

    // Update store status to inactive
    if (data.store_id) {
      await supabase
        .from('store')
        .update({ status: 'inactive' })
        .eq('id', data.store_id);
    }

  } catch (error) {
    console.error('Error handling subscription deleted:', error);
  }
}

// Handle payment succeeded
async function handlePaymentSucceeded(invoice) {
  console.log('Processing invoice.payment_succeeded:', invoice.id);
  
  // Payment succeeded - subscription should remain active
  // This is mainly for logging and potential future features
}

// Handle payment failed
async function handlePaymentFailed(invoice) {
  console.log('Processing invoice.payment_failed:', invoice.id);
  
  // Payment failed - Stripe will handle retry logic
  // We might want to send notifications or update status based on business logic
}

export default router;