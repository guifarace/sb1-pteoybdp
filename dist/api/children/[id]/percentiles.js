import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabase = createClient(supabaseUrl, supabaseKey);

export default async function handler(req) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== 'GET') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { 
        status: 405, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }

  try {
    console.log('Starting getChildPercentiles function...');
    
    // Extract child_id from URL path
    const url = new URL(req.url);
    const pathParts = url.pathname.split('/');
    const childId = pathParts[pathParts.length - 2]; // Get ID from /api/children/[id]/percentiles

    if (!childId) {
      console.log('Missing child_id in URL path');
      return new Response(
        JSON.stringify({ error: 'Missing child_id in URL path' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    console.log(`Fetching percentiles for child: ${childId}`);

    // Query the children table for the specific child using limit(1) to avoid PGRST116 error
    const { data: childrenData, error: childError } = await supabase
      .from('children')
      .select(`
        id,
        age_months,
        sex,
        height_cm,
        weight_kg,
        bmi,
        percentile_height,
        percentile_weight,
        updated_at
      `)
      .eq('id', childId)
      .limit(1);

    if (childError) {
      console.error('Supabase error:', childError);
      return new Response(
        JSON.stringify({ 
          error: 'Failed to fetch child data',
          message: childError.message
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Check if any records were returned
    if (!childrenData || childrenData.length === 0) {
      console.log('Child not found:', childId);
      return new Response(
        JSON.stringify({ error: 'Child not found' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Get the first (and only) record
    const childData = childrenData[0];
    console.log('Successfully retrieved child data:', childData.id);

    // Format the response
    const response = {
      child_id: childData.id,
      age_months: childData.age_months,
      sex: childData.sex,
      height_cm: childData.height_cm,
      weight_kg: childData.weight_kg,
      bmi: childData.bmi,
      percentile_height: childData.percentile_height,
      percentile_weight: childData.percentile_weight,
      updated_at: childData.updated_at
    };

    console.log('Returning child percentiles:', response);

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Error in getChildPercentiles:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
}