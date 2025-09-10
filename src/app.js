import express from 'express';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';
import { corsMiddleware } from './middleware/cors.js';
import { requestLogger } from './middleware/logger.js';
import childrenRoutes from './routes/children.js';
import customersRoutes from './routes/customers.js';
import productsRoutes from './routes/products.js';
import emailLogsRoutes from './routes/email_logs.js';
import recommendationEventsRoutes from './routes/recommendation_events.js';
import stripeRoutes from './routes/stripe.js';
import shopifyRoutes from './routes/shopify.js';
import campaignsRoutes from './routes/campaigns.js';
import leadsRoutes from './routes/leads.js';
import OpenAI from 'openai';

dotenv.config();

// Initialize services
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  timeout: 10000,
  maxRetries: 2
});

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(corsMiddleware);
app.use(express.json());
app.use(requestLogger);

// Enhanced health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    service: 'Children API',
    message: 'Use /health-check for detailed service status',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

// Detailed health check endpoint
app.get('/health-check', async (req, res) => {
  const report = {
    supabase: "⚠️ Not tested",
    openai: "⚠️ Not tested",
    resend: "⚠️ Not tested"
  };

  try {
    // Test Supabase connection
    const { data, error } = await supabase.from("children").select("id").limit(1);
    report.supabase = error ? `❌ ${error.message}` : "✅ Connected";
  } catch (err) {
    report.supabase = `❌ ${err.message}`;
  }

  try {
    // Test OpenAI connection
    if (!process.env.OPENAI_API_KEY) {
      report.openai = "❌ API key not configured";
    } else {
      const models = await openai.models.list();
      report.openai = models.data.length > 0 ? "✅ Connected" : "❌ No models found";
    }
  } catch (err) {
    report.openai = `❌ ${err.message}`;
  }

  try {
    // Test Resend configuration
    if (process.env.RESEND_API_KEY) {
      if (process.env.RESEND_FROM) {
        report.resend = "✅ Configured";
      } else {
        report.resend = "⚠️ RESEND_FROM missing";
      }
    } else {
      report.resend = "❌ RESEND_API_KEY missing";
    }
  } catch (err) {
    report.resend = `❌ ${err.message}`;
  }

  res.json({
    timestamp: new Date().toISOString(),
    services: report,
    overall_status: Object.values(report).every(status => status.includes('✅')) ? 'healthy' : 'degraded'
  });
});

// Routes
app.use('/children', childrenRoutes);
app.use('/customers', customersRoutes);
app.use('/products', productsRoutes);
app.use('/email_logs', emailLogsRoutes);
app.use('/recommendation_events', recommendationEventsRoutes);
app.use('/stripe', stripeRoutes);
app.use('/shopify', shopifyRoutes);
app.use('/campaigns', campaignsRoutes);
app.use('/leads', leadsRoutes);

// Email test endpoint
app.get('/emails/test', (req, res) => {
  const email = {
    subject: "Novas recomendações para {child_name}",
    body: "Olá, confira os produtos ideais para a fase {phase}: {product_name}. Aproveite nossas dicas e cuide do desenvolvimento do seu filho!"
  };
  res.json(email);
});

// Test endpoint for OpenAI connection
app.get('/test-openai', async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ 
        error: "OpenAI API key not configured. Please set OPENAI_API_KEY environment variable." 
      });
    }
    
    const resp = await openai.models.list();
    res.json(resp);
  } catch (error) {
    console.error("Erro OpenAI:", error.message);
    
    // Handle different types of OpenAI errors
    if (error.name === 'APIConnectionError') {
      res.status(503).json({ 
        error: "Unable to connect to OpenAI API. Please check your internet connection and try again later.",
        details: "This may be due to network issues, firewall restrictions, or OpenAI service outage."
      });
    } else if (error.status === 401) {
      res.status(401).json({ 
        error: "Invalid OpenAI API key. Please check your OPENAI_API_KEY environment variable." 
      });
    } else {
      res.status(500).json({ 
        error: "OpenAI API error", 
        message: error.message 
      });
    }
  }
});

// Subscription validation middleware
async function validateActiveSubscription(req, res, next) {
  try {
    const { store_id } = req.body;
    
    if (!store_id) {
      return res.status(400).json({
        error: 'store_id is required for this operation'
      });
    }

    // Check if store has active subscription
    const { data: subscription, error } = await supabase
      .from('stripesubscription')
      .select('status, end_date')
      .eq('store_id', store_id)
      .eq('status', 'active')
      .single();

    if (error || !subscription) {
      return res.status(403).json({
        error: 'Active subscription required',
        message: 'This store does not have an active subscription'
      });
    }

    // Check if subscription hasn't expired
    if (subscription.end_date && new Date(subscription.end_date) < new Date()) {
      return res.status(403).json({
        error: 'Subscription expired',
        message: 'The subscription for this store has expired'
      });
    }

    next();
  } catch (error) {
    console.error('Error validating subscription:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to validate subscription'
    });
  }
}

// AI Recommendations endpoint
app.post('/recommendations/ai', validateActiveSubscription, async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ 
        error: "OpenAI API key not configured. Please set OPENAI_API_KEY environment variable." 
      });
    }
    
    const { age, percentile, phase, sex } = req.body;

    // Validate required fields
    if (!age || !percentile || !phase || !sex) {
      return res.status(400).json({ 
        error: "Missing required fields: age, percentile, phase, sex" 
      });
    }

    const prompt = `
Você é um assistente que recomenda produtos infantis para pais nos EUA.

Dados da criança:
- Idade: ${age} anos
- Percentil: ${percentile}
- Fase de desenvolvimento: ${phase}
- Sexo: ${sex}

Instruções:
- Retorne apenas JSON válido, sem comentários nem texto extra
- Inclua entre 3 e 5 produtos
- Cada produto deve ter:
  - name
  - category (ex: Toys, Clothes, Health)
  - age_range
  - text (≤ 20 palavras, consultivo e amigável)

Formato de saída:
[
  { "name": "...", "category": "...", "age_range": "...", "text": "..." }
]
`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 400
      });

      const aiText = response.choices[0].message.content.trim();

      // Garantir que seja JSON válido
      const products = JSON.parse(aiText);

      res.json({ products });
    } catch (openaiError) {
      console.error("OpenAI API Error:", openaiError.message);
      
      // Return fallback recommendations if OpenAI fails
      const fallbackProducts = [
        { "name": "Educational Building Blocks", "category": "Toys", "age_range": "2-5 years", "text": "Perfect for developing motor skills and creativity" },
        { "name": "Interactive Learning Book", "category": "Education", "age_range": "3-6 years", "text": "Engaging stories that promote reading skills" },
        { "name": "Art Supply Set", "category": "Creative", "age_range": "3-8 years", "text": "Encourage artistic expression and imagination" }
      ];
      
      res.json({ 
        products: fallbackProducts,
        note: "Using fallback recommendations due to AI service unavailability"
      });
    }

  } catch (error) {
    console.error("Erro IA:", error);
    res.status(500).json({ error: "Falha ao gerar recomendações IA" });
  }
});

// AI Email generation endpoint
app.post('/emails/ai', validateActiveSubscription, async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ 
        error: "OpenAI API key not configured. Please set OPENAI_API_KEY environment variable." 
      });
    }
    
    const { child_name, phase, products } = req.body;

    // Validate required fields
    if (!child_name || !phase || !products || !Array.isArray(products)) {
      return res.status(400).json({ 
        error: "Missing required fields: child_name, phase, products (array)" 
      });
    }

    const productList = products.map(p => p.name).join(", ");

    const prompt = `
Você é um assistente que cria e-mails curtos, amigáveis e confiáveis para pais nos EUA.

Dados recebidos:
- Nome da criança: ${child_name}
- Fase: ${phase}
- Produtos recomendados: ${productList}

Instruções:
- Retorne apenas JSON válido
- Inclua:
  - subject: título curto (máx. 8 palavras)
  - body: mensagem (≤ 80 palavras), consultiva e positiva
- No body:
  - chame a criança pelo nome
  - mencione a fase
  - cite até 3 produtos de forma natural
  - finalize com incentivo leve (ex: "Aproveite estas recomendações para apoiar o crescimento de ${child_name}!")

Formato de saída:
{
  "subject": "...",
  "body": "..."
}
`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 300
      });

      const aiText = response.choices[0].message.content.trim();

      const email = JSON.parse(aiText);

      res.json(email);
    } catch (openaiError) {
      console.error("OpenAI API Error:", openaiError.message);
      
      // Return fallback email if OpenAI fails
      const fallbackEmail = {
        subject: `New recommendations for ${child_name}`,
        body: `Hi! We have some great product recommendations for ${child_name} in the ${phase} phase. Check out these items: ${productList.split(", ").slice(0, 2).join(", ")}. These products are perfect for supporting your child's development!`
      };
      
      res.json({ 
        ...fallbackEmail,
        note: "Using fallback email due to AI service unavailability"
      });
    }

  } catch (error) {
    console.error("Erro IA:", error);
    res.status(500).json({ error: "Falha ao gerar e-mail IA" });
  }
});

// API Routes (for serverless functions simulation)
app.post('/api/children/calculate-percentiles', async (req, res) => {
  try {
    // Import the handler dynamically
    const { default: handler } = await import('../api/children/calculate-percentiles.js');
    
    // Create a Request object from Express request
    const request = new Request(`http://localhost:${PORT}/api/children/calculate-percentiles`, {
      method: req.method,
      headers: req.headers,
      body: JSON.stringify(req.body)
    });
    
    // Call the handler
    const response = await handler(request);
    const data = await response.json();
    
    // Send the response
    res.status(response.status).json(data);
  } catch (error) {
    console.error('Error in calculate-percentiles endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// GET /api/children/:id/percentiles - Get child percentiles
app.get('/api/children/:id/percentiles', async (req, res) => {
  try {
    // Import the handler dynamically
    const { default: handler } = await import('../api/children/[id]/percentiles.js');
    
    // Create a Request object from Express request
    const request = new Request(`http://localhost:${PORT}/api/children/${req.params.id}/percentiles`, {
      method: req.method,
      headers: req.headers
    });
    
    // Call the handler
    const response = await handler(request);
    const data = await response.json();
    
    // Send the response
    res.status(response.status).json(data);
  } catch (error) {
    console.error('Error in get-percentiles endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// POST /api/children/:id/define-phase - Define child growth phase
app.post('/api/children/:id/define-phase', async (req, res) => {
  try {
    // Import the handler dynamically
    const { default: handler } = await import('../api/children/[id]/define-phase.js');
    
    // Create a Request object from Express request
    const request = new Request(`http://localhost:${PORT}/api/children/${req.params.id}/define-phase`, {
      method: req.method,
      headers: req.headers,
      body: JSON.stringify(req.body)
    });
    
    // Call the handler
    const response = await handler(request);
    const data = await response.json();
    
    // Send the response
    res.status(response.status).json(data);
  } catch (error) {
    console.error('Error in define-phase endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// GET /api/children/:id/phase - Get child growth phase
app.get('/api/children/:id/phase', async (req, res) => {
  try {
    // Import the handler dynamically
    const { default: handler } = await import('../api/children/[id]/phase.js');
    
    // Create a Request object from Express request
    const request = new Request(`http://localhost:${PORT}/api/children/${req.params.id}/phase`, {
      method: req.method,
      headers: req.headers
    });
    
    // Call the handler
    const response = await handler(request);
    const data = await response.json();
    
    // Send the response
    res.status(response.status).json(data);
  } catch (error) {
    console.error('Error in get-phase endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// GET /api/children/:id/recommendations - Get product recommendations for child
app.get('/api/children/:id/recommendations', async (req, res) => {
  try {
    // Import the handler dynamically
    const { default: handler } = await import('../api/children/[id]/recommendations.js');
    
    // Create a Request object from Express request
    const request = new Request(`http://localhost:${PORT}/api/children/${req.params.id}/recommendations`, {
      method: req.method,
      headers: req.headers
    });
    
    // Call the handler
    const response = await handler(request);
    const data = await response.json();
    
    // Send the response
    res.status(response.status).json(data);
  } catch (error) {
    console.error('Error in recommendations endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// Root endpoint with API documentation
app.get('/', (req, res) => {
  res.json({
    message: 'Children API Server',
    version: '1.0.0',
    endpoints: {
      'GET /health': 'Health check',
      'GET /children': 'Get up to 50 children records',
      'GET /customers': 'Get up to 50 customer records',
      'GET /products': 'Get up to 50 product records',
      'GET /email_logs': 'Get up to 50 email log records',
      'GET /recommendation_events': 'Get up to 50 recommendation event records',
      'POST /api/children/calculate-percentiles': 'Calculate growth percentiles for a child',
      'POST /api/children/:id/define-phase': 'Define growth phase for a child',
      'GET /api/children/:id/phase': 'Get growth phase for a child',
      'GET /api/children/:id/recommendations': 'Get product recommendations for a child',
      'POST /stripe/checkout/session': 'Create Stripe checkout session',
      'POST /stripe/webhook': 'Handle Stripe webhook events',
      'POST /shopify/webhook/customers': 'Handle Shopify customer webhooks',
      'POST /shopify/webhook/orders': 'Handle Shopify order webhooks',
      'GET /shopify/logs': 'View Shopify webhook logs',
      'GET /shopify/customers': 'List Shopify customers',
      'GET /shopify/orders': 'List Shopify orders',
      'GET /campaigns/logs': 'Get campaign logs with optional filters',
      'POST /children': 'Create a new child record',
      'POST /customers': 'Create a new customer record',
      'PUT /children/:id': 'Update an existing child record',
      'DELETE /children/:id': 'Delete an existing child record'
    },
    example_response: {
      'GET /children': [
        {
          id: "uuid-1234",
          pseudo_id: "child_001", 
          gender: "female",
          birth_date: "2018-02-14",
          clothing_size: "10",
          shoe_size: "32"
        }
      ],
      'GET /customers': [
        {
          id: "uuid-2001",
          store_id: "uuid-store1",
          email: "test@example.com",
          first_name: "John",
          last_name: "Doe"
        }
      ],
      'GET /products': [
        {
          id: "uuid-3001",
          store_id: "uuid-store1",
          shopify_product_id: "12345",
          name: "Kids T-Shirt",
          tags: ["clothing", "kids", "cotton"],
          price_usd: 19.99,
          available: true
        }
      ],
      'GET /email_logs': [
        {
          id: "uuid-4001",
          store_id: "uuid-store1",
          customer_id: "uuid-customer1",
          child_id: "uuid-child1",
          recommendation_event_id: "uuid-event1",
          subject: "Product Recommendation",
          body: "We have some great products for your child!",
          status: "sent",
          sent_at: "2024-01-15T10:30:00Z"
        }
      ],
      'GET /recommendation_events': [
        {
          id: "uuid-5001",
          child_id: "uuid-child1",
          product_id: "uuid-product1",
          event_type: "size_recommendation",
          sent_at: "2024-01-15T14:20:00Z",
          status: "sent"
        }
      ],
      'GET /campaigns/logs': [
        {
          id: "uuid-6001",
          child_id: "uuid-child1",
          products: [
            {
              name: "Kids T-Shirt",
              category: "Clothing",
              recommended_size: "8"
            }
          ],
          email: {
            subject: "New recommendations for Emma",
            body: "Hi! We have some great products for Emma..."
          },
          status: "sent",
          created_at: "2024-01-15T14:30:00Z"
        }
      ],
      'POST /children': {
        id: "uuid-1235",
        pseudo_id: "child_002",
        gender: "male",
        birth_date: "2017-08-21",
        height_cm: 122,
        weight_kg: 24,
        clothing_size: "10",
        shoe_size: "31"
      },
      required_fields: {
        children: ["customer_id", "store_id", "pseudo_id", "gender", "birth_date", "height_cm", "weight_kg", "clothing_size", "shoe_size"],
        customers: ["store_id", "email", "first_name", "last_name"],
        products: ["store_id", "name", "price_usd"],
        email_logs: ["store_id", "customer_id", "subject", "body"],
        recommendation_events: ["child_id", "product_id", "event_type"]
      },
      campaign_logs_filters: {
        child_id: "UUID of specific child (optional)",
        status: "sent, failed, or pending (optional)",
        date_from: "ISO date string for start date (optional)",
        date_to: "ISO date string for end date (optional)",
        limit: "Number of records to return (1-1000, default: 50)"
      }
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    message: `The endpoint ${req.method} ${req.originalUrl} does not exist`
  });
});

// Error handler
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({
    error: 'Internal server error',
    message: error.message
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`👶 Children endpoint: http://localhost:${PORT}/children`);
});

export default app;