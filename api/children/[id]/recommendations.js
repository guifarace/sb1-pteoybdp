import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Função para gerar produtos fictícios baseados nos dados da criança
function generatePlaceholderProducts(childData) {
  const { age_months, phase, percentile_height, percentile_weight } = childData;
  
  // Determinar tamanho recomendado baseado na idade e percentis
  let recommendedSize = "M";
  if (age_months < 24) recommendedSize = "2T";
  else if (age_months < 48) recommendedSize = "4T";
  else if (age_months < 72) recommendedSize = "6";
  else if (age_months < 96) recommendedSize = "8";
  else recommendedSize = "10";

  // Ajustar tamanho baseado nos percentis
  if (percentile_height > 85 || percentile_weight > 85) {
    recommendedSize = recommendedSize === "2T" ? "3T" : 
                     recommendedSize === "4T" ? "5T" :
                     (parseInt(recommendedSize) + 2).toString();
  }

  const reason = `fase ${phase}, altura percentil ${percentile_height}`;

  return [
    {
      product_id: "prod_001",
      name: "Camiseta Básica",
      category: "Roupas",
      recommended_size: recommendedSize,
      reason: reason
    },
    {
      product_id: "prod_002", 
      name: "Calça Jeans",
      category: "Roupas",
      recommended_size: recommendedSize,
      reason: reason
    },
    {
      product_id: "prod_003",
      name: "Tênis Esportivo",
      category: "Calçados",
      recommended_size: Math.floor(age_months / 12 + 20).toString(),
      reason: reason
    },
    {
      product_id: "prod_004",
      name: "Jaqueta",
      category: "Roupas",
      recommended_size: recommendedSize,
      reason: reason
    }
  ];
}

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
    console.log('Starting getChildRecommendations function...');
    
    // Extract child_id from URL path
    const url = new URL(req.url);
    const pathParts = url.pathname.split('/');
    const childId = pathParts[pathParts.length - 2]; // Get ID from /api/children/[id]/recommendations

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

    console.log(`Fetching recommendations for child: ${childId}`);

    // Query the children table for the specific child
    const { data: childrenData, error: childError } = await supabase
      .from('children')
      .select('id, age_months, phase, percentile_height, percentile_weight')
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

    // Check if any records were found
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
    console.log('Successfully retrieved child data for recommendations:', childData.id);

    // Generate placeholder product recommendations
    const recommendations = generatePlaceholderProducts(childData);
    
    console.log(`Generated ${recommendations.length} product recommendations`);

    return new Response(
      JSON.stringify(recommendations),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Error in getChildRecommendations:', error);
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