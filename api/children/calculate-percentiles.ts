import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabase = createClient(supabaseUrl, supabaseKey);

interface CalculatePercentilesRequest {
  child_id: string;
  age_months: number;
  sex: string;
  height_cm: number;
  weight_kg: number;
}

interface GrowthStandard {
  age_months: number;
  sex: string;
  p3_height: number;
  p15_height: number;
  p50_height: number;
  p85_height: number;
  p97_height: number;
  p3_weight: number;
  p15_weight: number;
  p50_weight: number;
  p85_weight: number;
  p97_weight: number;
}

interface PercentilesResponse {
  child_id: string;
  age_months: number;
  sex: string;
  height_cm: number;
  weight_kg: number;
  bmi: number;
  percentile_height: number;
  percentile_weight: number;
  classification: {
    height: string;
    weight: string;
  };
}

// Função para interpolação linear entre percentis
function interpolatePercentile(value: number, percentiles: number[]): number {
  const percentileValues = [3, 15, 50, 85, 97];
  
  // Se o valor está abaixo do P3
  if (value <= percentiles[0]) {
    return Math.max(1, 3 * (value / percentiles[0]));
  }
  
  // Se o valor está acima do P97
  if (value >= percentiles[4]) {
    return Math.min(99, 97 + 2 * ((value - percentiles[4]) / (percentiles[4] * 0.1)));
  }
  
  // Interpolação entre percentis
  for (let i = 0; i < percentiles.length - 1; i++) {
    if (value >= percentiles[i] && value <= percentiles[i + 1]) {
      const ratio = (value - percentiles[i]) / (percentiles[i + 1] - percentiles[i]);
      return percentileValues[i] + ratio * (percentileValues[i + 1] - percentileValues[i]);
    }
  }
  
  return 50; // Fallback para mediana
}

// Função para classificar percentis
function classifyPercentile(percentile: number): string {
  if (percentile < 3) return 'muito baixo';
  if (percentile < 15) return 'baixo';
  if (percentile <= 85) return 'adequado';
  if (percentile <= 97) return 'alto';
  return 'muito alto';
}

export default async function handler(req: Request): Promise<Response> {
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
    console.log('Starting calculatePercentiles function...');
    
    const body: CalculatePercentilesRequest = await req.json();
    const { child_id, age_months, sex, height_cm, weight_kg } = body;

    // Validar campos obrigatórios
    const requiredFields = { child_id, age_months, sex, height_cm, weight_kg };
    const missingFields = Object.entries(requiredFields)
      .filter(([key, value]) => value === undefined || value === null || value === '')
      .map(([key]) => key);

    if (missingFields.length > 0) {
      console.log('Missing required fields:', missingFields);
      return new Response(
        JSON.stringify({
          error: 'Missing required fields',
          missing_fields: missingFields
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Validar tipos e valores
    if (typeof age_months !== 'number' || age_months < 0 || age_months > 240) {
      return new Response(
        JSON.stringify({ error: 'Invalid age_months. Must be between 0 and 240' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    if (!['M', 'F'].includes(sex)) {
      return new Response(
        JSON.stringify({ error: 'Invalid sex. Must be "M" or "F"' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    if (typeof height_cm !== 'number' || height_cm <= 0 || height_cm > 250) {
      return new Response(
        JSON.stringify({ error: 'Invalid height_cm. Must be between 0 and 250' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    if (typeof weight_kg !== 'number' || weight_kg <= 0 || weight_kg > 200) {
      return new Response(
        JSON.stringify({ error: 'Invalid weight_kg. Must be between 0 and 200' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    console.log(`Processing child ${child_id}: ${age_months} months, ${sex}, ${height_cm}cm, ${weight_kg}kg`);

    // Verificar se a criança existe
    const { data: childData, error: childError } = await supabase
      .from('children')
      .select('id')
      .eq('id', child_id)
      .single();

    if (childError || !childData) {
      console.log('Child not found:', child_id);
      return new Response(
        JSON.stringify({ 
          error: 'Child not found',
          message: `No child found with id: ${child_id}`
        }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Consultar padrões de crescimento da OMS
    console.log('Querying growth standards...');
    const { data: growthStandards, error: growthError } = await supabase
      .from('growth_standards')
      .select('*')
      .eq('sex', sex)
      .eq('age_months', age_months)
      .single();

    if (growthError || !growthStandards) {
      console.log('Growth standards not found for:', { sex, age_months });
      return new Response(
        JSON.stringify({ 
          error: 'Growth standards not found',
          message: `No growth standards found for sex: ${sex}, age: ${age_months} months`
        }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const standards = growthStandards as GrowthStandard;
    console.log('Found growth standards:', standards);

    // Calcular percentis de altura e peso
    const heightPercentiles = [
      standards.p3_height,
      standards.p15_height,
      standards.p50_height,
      standards.p85_height,
      standards.p97_height
    ];

    const weightPercentiles = [
      standards.p3_weight,
      standards.p15_weight,
      standards.p50_weight,
      standards.p85_weight,
      standards.p97_weight
    ];

    const percentile_height = Math.round(interpolatePercentile(height_cm, heightPercentiles));
    const percentile_weight = Math.round(interpolatePercentile(weight_kg, weightPercentiles));

    console.log('Calculated percentiles:', { percentile_height, percentile_weight });

    // Calcular IMC
    const bmi = Math.round((weight_kg / Math.pow(height_cm / 100, 2)) * 10) / 10;

    // Classificar percentis
    const classification = {
      height: classifyPercentile(percentile_height),
      weight: classifyPercentile(percentile_weight)
    };

    console.log('Classifications:', classification);

    // Salvar resultados na tabela children
    const { error: updateError } = await supabase
      .from('children')
      .update({
        percentile_height,
        percentile_weight,
        bmi,
        updated_at: new Date().toISOString()
      })
      .eq('id', child_id);

    if (updateError) {
      console.error('Error updating child record:', updateError);
      return new Response(
        JSON.stringify({ 
          error: 'Failed to update child record',
          message: updateError.message
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    console.log('Successfully updated child record with percentiles');

    // Preparar resposta
    const response: PercentilesResponse = {
      child_id,
      age_months,
      sex,
      height_cm,
      weight_kg,
      bmi,
      percentile_height,
      percentile_weight,
      classification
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
    console.error('Error in calculatePercentiles:', error);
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