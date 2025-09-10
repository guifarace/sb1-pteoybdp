import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Função para definir fase de crescimento baseada na idade em meses
function definePhase(age_months) {
  if (age_months >= 0 && age_months <= 11) return "Infant";
  if (age_months >= 12 && age_months <= 35) return "Toddler";
  if (age_months >= 36 && age_months <= 59) return "Preschooler";
  if (age_months >= 60 && age_months <= 95) return "Early School";
  if (age_months >= 96 && age_months <= 143) return "Late School";
  if (age_months >= 144) return "Teen";
  
  // Fallback para idades inválidas
  return "Unknown";
}

export default async function handler(req) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { 
        status: 405, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }

  try {
    console.log('Starting definePhase function...');
    
    // Extract child_id from URL path
    const url = new URL(req.url);
    const pathParts = url.pathname.split('/');
    const childId = pathParts[pathParts.length - 2]; // Get ID from /api/children/[id]/define-phase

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

    console.log(`Processing phase definition for child: ${childId}`);

    // Buscar idade da criança no Supabase
    const { data: childrenData, error: childError } = await supabase
      .from('children')
      .select('id, age_months')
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
    const age_months = childData.age_months;

    console.log(`Child age: ${age_months} months`);

    // Calcular fase usando definePhase()
    const phase = definePhase(age_months);
    console.log(`Calculated phase: ${phase}`);

    // Atualizar coluna phase na tabela children
    const { error: updateError } = await supabase
      .from('children')
      .update({ phase, updated_at: new Date().toISOString() })
      .eq('id', childId);

    if (updateError) {
      console.error('Error updating child phase:', updateError);
      return new Response(
        JSON.stringify({ 
          error: 'Failed to update child phase',
          message: updateError.message
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    console.log('Successfully updated child phase');

    // Retornar resposta
    const response = {
      child_id: childId,
      phase: phase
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
    console.error('Error in definePhase:', error);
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