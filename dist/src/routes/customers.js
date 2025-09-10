import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// GET /customers - Return up to 50 customer records
router.get('/', async (req, res) => {
  try {
    console.log('Fetching customers from Supabase...');
    
    const { data, error } = await supabase
      .from('customer')
      .select('id, store_id, email, first_name, last_name')
      .limit(50)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({
        error: 'Failed to fetch customers',
        message: error.message
      });
    }

    // Format the response data
    const formattedData = data.map(customer => ({
      id: customer.id,
      store_id: customer.store_id,
      email: customer.email,
      first_name: customer.first_name,
      last_name: customer.last_name
    }));

    console.log(`Successfully retrieved ${formattedData.length} customer records`);
    
    res.json(formattedData);
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// POST /customers - Create a new customer record
router.post('/', async (req, res) => {
  try {
    const {
      store_id,
      email,
      first_name,
      last_name
    } = req.body;

    // Validate required fields
    const requiredFields = {
      store_id,
      email,
      first_name,
      last_name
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

    console.log('Creating new customer in Supabase...');

    const { data, error } = await supabase
      .from('customer')
      .insert([{
        store_id,
        email,
        first_name,
        last_name
      }])
      .select('id, store_id, email, first_name, last_name')
      .single();

    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({
        error: 'Failed to create customer',
        message: error.message
      });
    }

    console.log('Successfully created customer:', data.id);

    // Format the response data
    const responseData = {
      id: data.id,
      store_id: data.store_id,
      email: data.email,
      first_name: data.first_name,
      last_name: data.last_name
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

export default router;