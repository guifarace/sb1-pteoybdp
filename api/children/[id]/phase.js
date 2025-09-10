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
    console.log('Starting getChildPhase function...');
    
    // Extract child_id from URL path
    const url = new URL(req.url);
    const pathParts = url.pathname.split('/');
    const childId = pathParts[pathParts.length - 2]; // Get ID from /api/children/[id]/phase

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

    console.log(`Fetching phase for child: ${childId}`);

    // Consultar fase da criança no Supabase
    const { data: childrenData, error: childError } = await supabase
      .from('children')
      .select('id, phase')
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

    // Verificar se a criança existe
    if (!childrenData || childrenData.length === 0) {
      console.log('Child not found:', childId);
      return new Response(
        JSON.stringify({ error: 'Criança não encontrada' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const childData = childrenData[0];
    console.log('Successfully retrieved child phase:', childData.phase);

    // Retornar resposta
    const response = {
      child_id: childData.id,
      phase: childData.phase
    };

    console.log('Returning response:', response);

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Error in getChildPhase:', error);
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