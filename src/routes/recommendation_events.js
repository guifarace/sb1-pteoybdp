import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// Middleware to validate active subscription
async function validateActiveSubscription(req, res, next) {
  try {
    const { child_id } = req.body;
    
    if (!child_id) {
      return next(); // Skip validation if no child_id
    }

    // Get store_id from child
    const { data: childData, error: childError } = await supabase
      .from('child')
      .select('store_id')
      .eq('id', child_id)
      .single();

    if (childError || !childData) {
      return next(); // Skip validation if child not found
    }

    // Check if store has active subscription
    const { data: subscription, error } = await supabase
      .from('stripesubscription')
      .select('status, end_date')
      .eq('store_id', childData.store_id)
      .eq('status', 'active')
      .single();

    if (error || !subscription) {
      return res.status(403).json({
        error: 'Active subscription required',
        message: 'This store does not have an active subscription to send recommendations'
      });
    }

    // Check if subscription hasn't expired
    if (subscription.end_date && new Date(subscription.end_date) < new Date()) {
      return res.status(403).json({
        error: 'Subscription expired',
        message: 'The subscription for this store has expired'
      });
    }

    next();
  } catch (error) {
    console.error('Error validating subscription for recommendations:', error);
    next(); // Continue on error to avoid breaking existing functionality
  }
}

// GET /recommendation_events - Return up to 50 recommendation event records
router.get('/', async (req, res) => {
  try {
    console.log('Fetching recommendation events from Supabase...');
    
    const { data, error } = await supabase
      .from('recommendationevent')
      .select('id, child_id, product_id, event_type, sent_at, status')
      .limit(50)
      .order('sent_at', { ascending: false });

    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({
        error: 'Failed to fetch recommendation events',
        message: error.message
      });
    }

    // Format the response data
    const formattedData = data.map(event => ({
      id: event.id,
      child_id: event.child_id,
      product_id: event.product_id,
      event_type: event.event_type,
      sent_at: event.sent_at,
      status: event.status
    }));

    console.log(`Successfully retrieved ${formattedData.length} recommendation event records`);
    
    res.json(formattedData);
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

export default router;

// POST /recommendation_events - Create a new recommendation event record
router.post('/', validateActiveSubscription, async (req, res) => {
  try {
    const {
      child_id,
      product_id,
      event_type,
      sent_at,
      status
    } = req.body;

    // Validate required fields
    const requiredFields = {
      child_id,
      product_id,
      event_type
    };

    const missingFields = Object.entries(requiredFields)
      .filter(([key, value]) => value === undefined || value === null || value === '')
      .map(([key]) => key);

    if (missingFields.length > 0) {
      return res.status(400).json({
        error: 'Missing required fields',
        missing_fields: missingFields
      });
    }

    console.log('Creating new recommendation event in Supabase...');

    const { data, error } = await supabase
      .from('recommendationevent')
      .insert([{
        child_id,
        product_id,
        event_type,
        sent_at: sent_at || new Date().toISOString(),
        status: status || 'pending'
      }])
      .select('id, child_id, product_id, event_type, sent_at, status')
      .single();

    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({
        error: 'Failed to create recommendation event',
        message: error.message
      });
    }

    console.log('Successfully created recommendation event:', data.id);

    // Format the response data
    const responseData = {
      id: data.id,
      child_id: data.child_id,
      product_id: data.product_id,
      event_type: data.event_type,
      sent_at: data.sent_at,
      status: data.status
    };

    res.status(201).json(responseData);
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});