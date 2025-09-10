import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// GET /email_logs - Return up to 50 email log records
router.get('/', async (req, res) => {
  try {
    console.log('Fetching email logs from Supabase...');
    
    const { data, error } = await supabase
      .from('emaillog')
      .select('id, store_id, customer_id, child_id, recommendation_event_id, subject, body, status, sent_at')
      .limit(50)
      .order('sent_at', { ascending: false });

    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({
        error: 'Failed to fetch email logs',
        message: error.message
      });
    }

    // Format the response data
    const formattedData = data.map(emailLog => ({
      id: emailLog.id,
      store_id: emailLog.store_id,
      customer_id: emailLog.customer_id,
      child_id: emailLog.child_id,
      recommendation_event_id: emailLog.recommendation_event_id,
      subject: emailLog.subject,
      body: emailLog.body,
      status: emailLog.status,
      sent_at: emailLog.sent_at
    }));

    console.log(`Successfully retrieved ${formattedData.length} email log records`);
    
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

// POST /email_logs - Create a new email log record
router.post('/', async (req, res) => {
  try {
    const {
      store_id,
      customer_id,
      child_id,
      recommendation_event_id,
      subject,
      body,
      status,
      sent_at
    } = req.body;

    // Validate required fields
    const requiredFields = {
      store_id,
      customer_id,
      subject,
      body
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

    console.log('Creating new email log in Supabase...');

    const { data, error } = await supabase
      .from('emaillog')
      .insert([{
        store_id,
        customer_id,
        child_id: child_id || null,
        recommendation_event_id: recommendation_event_id || null,
        subject,
        body,
        status: status || 'pending',
        sent_at: sent_at || new Date().toISOString()
      }])
      .select('id, store_id, customer_id, child_id, recommendation_event_id, subject, body, status, sent_at')
      .single();

    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({
        error: 'Failed to create email log',
        message: error.message
      });
    }

    console.log('Successfully created email log:', data.id);

    // Format the response data
    const responseData = {
      id: data.id,
      store_id: data.store_id,
      customer_id: data.customer_id,
      child_id: data.child_id,
      recommendation_event_id: data.recommendation_event_id,
      subject: data.subject,
      body: data.body,
      status: data.status,
      sent_at: data.sent_at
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