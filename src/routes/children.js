import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// GET /children - Return up to 50 children records
router.get('/', async (req, res) => {
  try {
    console.log('Fetching children from Supabase...');
    
    const { data, error } = await supabase
      .from('children')
      .select('id, pseudo_id, gender, birth_date, clothing_size, shoe_size')
      .limit(50)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({
        error: 'Failed to fetch children',
        message: error.message
      });
    }

    // Format the response data
    const formattedData = data.map(child => ({
      id: child.id,
      pseudo_id: child.pseudo_id,
      gender: child.gender,
      birth_date: child.birth_date,
      clothing_size: child.clothing_size,
      shoe_size: child.shoe_size
    }));

    console.log(`Successfully retrieved ${formattedData.length} children records`);
    
    res.json(formattedData);
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// POST /children - Create a new child record
router.post('/', async (req, res) => {
  try {
    const {
      customer_id,
      store_id,
      pseudo_id,
      gender,
      birth_date,
      height_cm,
      weight_kg,
      clothing_size,
      shoe_size
    } = req.body;

    // Validate required fields
    const requiredFields = {
      customer_id,
      store_id,
      pseudo_id,
      gender,
      birth_date,
      height_cm,
      weight_kg,
      clothing_size,
      shoe_size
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

    console.log('Creating new child in Supabase...');

    const { data, error } = await supabase
      .from('child')
      .insert([{
        customer_id,
        store_id,
        pseudo_id,
        gender,
        birth_date,
        height_cm: parseFloat(height_cm),
        weight_kg: parseFloat(weight_kg),
        clothing_size,
        shoe_size
      }])
      .select('id, pseudo_id, gender, birth_date, height_cm, weight_kg, clothing_size, shoe_size')
      .single();
    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({
        error: 'Failed to create child',
        message: error.message
      });
    }

    console.log('Successfully created child:', data.id);

    // Format the response data
    const responseData = {
      id: data.id,
      pseudo_id: data.pseudo_id,
      gender: data.gender,
      birth_date: data.birth_date,
      height_cm: data.height_cm,
      weight_kg: data.weight_kg,
      clothing_size: data.clothing_size,
      shoe_size: data.shoe_size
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

// PUT /children/:id - Update an existing child record
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { height_cm, weight_kg, clothing_size, shoe_size } = req.body;

    // Validate that at least one field is provided for update
    if (!height_cm && !weight_kg && !clothing_size && !shoe_size) {
      return res.status(400).json({
        error: 'At least one field must be provided for update',
        allowed_fields: ['height_cm', 'weight_kg', 'clothing_size', 'shoe_size']
      });
    }

    // Build update object with only provided fields
    const updateData = {};
    if (height_cm !== undefined) updateData.height_cm = parseFloat(height_cm);
    if (weight_kg !== undefined) updateData.weight_kg = parseFloat(weight_kg);
    if (clothing_size !== undefined) updateData.clothing_size = clothing_size;
    if (shoe_size !== undefined) updateData.shoe_size = shoe_size;

    console.log(`Updating child ${id} in Supabase...`);

    const { data, error } = await supabase
      .from('child')
      .update(updateData)
      .eq('id', id)
      .select('id, pseudo_id, gender, birth_date, height_cm, weight_kg, clothing_size, shoe_size')
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        console.log('Child not found for update:', id);
        return res.status(404).json({
          error: 'Child not found',
          message: `No child found with id: ${id}`
        });
      }
      console.error('Supabase error:', error);
      return res.status(500).json({
        error: 'Failed to update child',
        message: error.message
      });
    }

    console.log('Successfully updated child:', data.id);

    // Format the response data
    const responseData = {
      id: data.id,
      pseudo_id: data.pseudo_id,
      gender: data.gender,
      birth_date: data.birth_date,
      height_cm: data.height_cm,
      weight_kg: data.weight_kg,
      clothing_size: data.clothing_size,
      shoe_size: data.shoe_size
    };

    res.json(responseData);
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// DELETE /children/:id - Delete an existing child record
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    console.log(`Deleting child ${id} from Supabase...`);

    const { data, error } = await supabase
      .from('child')
      .delete()
      .eq('id', id)
      .select('id')
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        console.log('Child not found for deletion:', id);
        return res.status(404).json({
          error: 'Child not found',
          message: `No child found with id: ${id}`
        });
      }
      console.error('Supabase error:', error);
      return res.status(500).json({
        error: 'Failed to delete child',
        message: error.message
      });
    }

    console.log('Successfully deleted child:', data.id);

    res.status(200).json({
      message: 'Child deleted successfully',
      id: data.id
    });
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

export default router;