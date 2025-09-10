import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// GET /products - Return up to 50 product records
router.get('/', async (req, res) => {
  try {
    console.log('Fetching products from Supabase...');
    
    const { data, error } = await supabase
      .from('product')
      .select('id, store_id, shopify_product_id, name, tags, price_usd, available')
      .limit(50)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({
        error: 'Failed to fetch products',
        message: error.message
      });
    }

    // Format the response data
    const formattedData = data.map(product => ({
      id: product.id,
      store_id: product.store_id,
      shopify_product_id: product.shopify_product_id,
      name: product.name,
      tags: product.tags,
      price_usd: product.price_usd,
      available: product.available
    }));

    console.log(`Successfully retrieved ${formattedData.length} product records`);
    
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

// POST /products - Create a new product record
router.post('/', async (req, res) => {
  try {
    const {
      store_id,
      shopify_product_id,
      name,
      tags,
      price_usd,
      available
    } = req.body;

    // Validate required fields
    const requiredFields = {
      store_id,
      name,
      price_usd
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

    console.log('Creating new product in Supabase...');

    const { data, error } = await supabase
      .from('product')
      .insert([{
        store_id,
        shopify_product_id: shopify_product_id || null,
        name,
        tags: tags || [],
        price_usd: parseFloat(price_usd),
        available: available !== undefined ? available : true
      }])
      .select('id, store_id, shopify_product_id, name, tags, price_usd, available')
      .single();

    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({
        error: 'Failed to create product',
        message: error.message
      });
    }

    console.log('Successfully created product:', data.id);

    // Format the response data
    const responseData = {
      id: data.id,
      store_id: data.store_id,
      shopify_product_id: data.shopify_product_id,
      name: data.name,
      tags: data.tags,
      price_usd: data.price_usd,
      available: data.available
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