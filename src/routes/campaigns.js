import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// Valid status values for validation
const VALID_STATUSES = ['sent', 'failed', 'pending'];

// GET /campaigns/logs - Return campaign logs with optional filters
router.get('/logs', async (req, res) => {
  try {
    console.log('Fetching campaign logs from Supabase...');
    
    const { child_id, status, date_from, date_to, limit = 50 } = req.query;

    // Validate status filter
    if (status && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        error: 'Invalid status filter',
        message: `Status must be one of: ${VALID_STATUSES.join(', ')}`,
        valid_statuses: VALID_STATUSES
      });
    }

    // Validate date filters
    if (date_from && isNaN(Date.parse(date_from))) {
      return res.status(400).json({
        error: 'Invalid date_from format',
        message: 'date_from must be a valid ISO date string (e.g., 2024-01-15 or 2024-01-15T10:30:00Z)'
      });
    }

    if (date_to && isNaN(Date.parse(date_to))) {
      return res.status(400).json({
        error: 'Invalid date_to format',
        message: 'date_to must be a valid ISO date string (e.g., 2024-01-15 or 2024-01-15T10:30:00Z)'
      });
    }

    // Validate limit
    const parsedLimit = parseInt(limit);
    if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 1000) {
      return res.status(400).json({
        error: 'Invalid limit',
        message: 'Limit must be a number between 1 and 1000'
      });
    }

    // Build query with filters
    let query = supabase
      .from('campaign_logs')
      .select('id, child_id, products, email, status, created_at')
      .order('created_at', { ascending: false })
      .limit(parsedLimit);

    // Apply filters
    if (child_id) {
      // Validate child_id is a valid UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(child_id)) {
        return res.status(400).json({
          error: 'Invalid child_id format',
          message: 'child_id must be a valid UUID'
        });
      }
      query = query.eq('child_id', child_id);
    }

    if (status) {
      query = query.eq('status', status);
    }

    if (date_from) {
      query = query.gte('created_at', new Date(date_from).toISOString());
    }

    if (date_to) {
      query = query.lte('created_at', new Date(date_to).toISOString());
    }

    // Execute query
    const { data, error } = await query;

    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({
        error: 'Failed to fetch campaign logs',
        message: error.message
      });
    }

    // Format the response data
    const formattedData = data.map(log => ({
      id: log.id,
      child_id: log.child_id,
      products: log.products,
      email: log.email,
      status: log.status,
      created_at: log.created_at
    }));

    console.log(`Successfully retrieved ${formattedData.length} campaign log records`);
    
    // Build response with metadata
    const response = {
      logs: formattedData,
      total: formattedData.length,
      filters_applied: {
        child_id: child_id || null,
        status: status || null,
        date_from: date_from || null,
        date_to: date_to || null,
        limit: parsedLimit
      }
    };

    res.json(response);
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

export default router;