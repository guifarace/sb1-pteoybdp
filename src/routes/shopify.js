import express from 'express';
import crypto from 'crypto';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// Middleware para validar assinatura HMAC do Shopify
function validateShopifyWebhook(req, res, next) {
  const hmacHeader = req.get('X-Shopify-Hmac-Sha256');
  const webhookSecret = process.env.SHOPIFY_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.error('SHOPIFY_WEBHOOK_SECRET not configured');
    return res.status(500).json({
      error: 'Webhook secret not configured'
    });
  }

  if (!hmacHeader) {
    console.error('Missing X-Shopify-Hmac-Sha256 header');
    return res.status(401).json({
      error: 'Missing HMAC signature'
    });
  }

  try {
    // Shopify envia o body como raw string, precisamos do buffer
    const body = req.rawBody || JSON.stringify(req.body);
    const calculatedHmac = crypto
      .createHmac('sha256', webhookSecret)
      .update(body, 'utf8')
      .digest('base64');

    if (calculatedHmac !== hmacHeader) {
      console.error('HMAC validation failed');
      return res.status(401).json({
        error: 'Invalid HMAC signature'
      });
    }

    console.log('✅ HMAC validation successful');
    next();
  } catch (error) {
    console.error('Error validating HMAC:', error);
    return res.status(500).json({
      error: 'HMAC validation error'
    });
  }
}

// Middleware para capturar raw body (necessário para validação HMAC)
function captureRawBody(req, res, next) {
  let data = '';
  req.setEncoding('utf8');
  
  req.on('data', (chunk) => {
    data += chunk;
  });
  
  req.on('end', () => {
    req.rawBody = data;
    try {
      req.body = JSON.parse(data);
    } catch (error) {
      console.error('Error parsing JSON:', error);
      return res.status(400).json({ error: 'Invalid JSON' });
    }
    next();
  });
}

// Função para salvar log do webhook
async function saveWebhookLog(eventType, payload, processed = false, errorMessage = null) {
  try {
    const { error } = await supabase
      .from('shopify_logs')
      .insert([{
        event_type: eventType,
        payload: payload,
        processed: processed,
        error_message: errorMessage
      }]);

    if (error) {
      console.error('Error saving webhook log:', error);
    } else {
      console.log(`📝 Webhook log saved: ${eventType}`);
    }
  } catch (error) {
    console.error('Error saving webhook log:', error);
  }
}

// POST /shopify/webhook/customers - Processar webhooks de clientes
router.post('/webhook/customers', captureRawBody, validateShopifyWebhook, async (req, res) => {
  try {
    const customer = req.body;
    const eventType = 'customers/create_or_update';

    console.log(`🛍️ Processing Shopify customer webhook: ${customer.id}`);

    // Salvar log do webhook
    await saveWebhookLog(eventType, customer);

    // Extrair dados do cliente
    const customerData = {
      shopify_customer_id: customer.id.toString(),
      name: `${customer.first_name || ''} ${customer.last_name || ''}`.trim() || null,
      email: customer.email || null,
      tags: customer.tags ? customer.tags.split(',').map(tag => tag.trim()) : []
    };

    console.log('Customer data to upsert:', customerData);

    // Inserir ou atualizar cliente (upsert)
    const { data, error } = await supabase
      .from('shopify_customers')
      .upsert([{
        ...customerData,
        updated_at: new Date().toISOString()
      }], {
        onConflict: 'shopify_customer_id',
        ignoreDuplicates: false
      })
      .select()
      .single();

    if (error) {
      console.error('Error upserting customer:', error);
      await saveWebhookLog(eventType, customer, false, error.message);
      return res.status(500).json({
        error: 'Failed to process customer webhook',
        message: error.message
      });
    }

    console.log('✅ Customer processed successfully:', data.id);

    // Tentar associar com children baseado em tags/email
    await associateCustomerWithChildren(data);

    // Marcar log como processado
    await saveWebhookLog(eventType, customer, true);

    res.status(200).json({
      message: 'Customer webhook processed successfully',
      customer_id: data.id
    });

  } catch (error) {
    console.error('Error processing customer webhook:', error);
    await saveWebhookLog('customers/error', req.body, false, error.message);
    
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// POST /shopify/webhook/orders - Processar webhooks de pedidos
router.post('/webhook/orders', captureRawBody, validateShopifyWebhook, async (req, res) => {
  try {
    const order = req.body;
    const eventType = 'orders/create_or_update';

    console.log(`🛒 Processing Shopify order webhook: ${order.id}`);

    // Salvar log do webhook
    await saveWebhookLog(eventType, order);

    // Extrair dados do pedido
    const orderData = {
      shopify_order_id: order.id.toString(),
      shopify_customer_id: order.customer?.id?.toString() || null,
      total: parseFloat(order.total_price || 0),
      currency: order.currency || 'USD',
      status: order.financial_status || 'pending'
    };

    console.log('Order data to upsert:', orderData);

    // Buscar customer_id se existe cliente associado
    let customer_id = null;
    if (orderData.shopify_customer_id) {
      const { data: customerData } = await supabase
        .from('shopify_customers')
        .select('id')
        .eq('shopify_customer_id', orderData.shopify_customer_id)
        .single();
      
      customer_id = customerData?.id || null;
    }

    // Inserir ou atualizar pedido (upsert)
    const { data, error } = await supabase
      .from('shopify_orders')
      .upsert([{
        ...orderData,
        customer_id: customer_id,
        updated_at: new Date().toISOString()
      }], {
        onConflict: 'shopify_order_id',
        ignoreDuplicates: false
      })
      .select()
      .single();

    if (error) {
      console.error('Error upserting order:', error);
      await saveWebhookLog(eventType, order, false, error.message);
      return res.status(500).json({
        error: 'Failed to process order webhook',
        message: error.message
      });
    }

    console.log('✅ Order processed successfully:', data.id);

    // Marcar log como processado
    await saveWebhookLog(eventType, order, true);

    res.status(200).json({
      message: 'Order webhook processed successfully',
      order_id: data.id
    });

  } catch (error) {
    console.error('Error processing order webhook:', error);
    await saveWebhookLog('orders/error', req.body, false, error.message);
    
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// Função para associar cliente com children baseado em tags/email
async function associateCustomerWithChildren(customer) {
  try {
    console.log(`🔗 Attempting to associate customer ${customer.id} with children`);

    // Buscar children que podem estar associados a este cliente
    // Pode usar email, tags, ou outros critérios de matching
    const { data: children, error } = await supabase
      .from('children')
      .select('id, pseudo_id')
      .limit(10); // Exemplo: buscar alguns children para associação

    if (error) {
      console.error('Error fetching children for association:', error);
      return;
    }

    // Lógica de associação baseada em tags ou outros critérios
    // Por exemplo, se o cliente tem tag "child_001", associar com pseudo_id "child_001"
    if (customer.tags && customer.tags.length > 0) {
      for (const tag of customer.tags) {
        if (tag.startsWith('child_')) {
          const pseudoId = tag;
          const matchingChild = children.find(child => child.pseudo_id === pseudoId);
          
          if (matchingChild) {
            console.log(`🎯 Found matching child: ${matchingChild.id} for tag: ${tag}`);
            // Aqui você pode criar uma tabela de relacionamento ou atualizar o children
            // Por exemplo, adicionar customer_id ao children ou criar uma tabela de relacionamento
          }
        }
      }
    }

  } catch (error) {
    console.error('Error associating customer with children:', error);
  }
}

// GET /shopify/logs - Visualizar logs dos webhooks (para debug)
router.get('/logs', async (req, res) => {
  try {
    const { limit = 50, event_type } = req.query;

    let query = supabase
      .from('shopify_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(parseInt(limit));

    if (event_type) {
      query = query.eq('event_type', event_type);
    }

    const { data, error } = await query;

    if (error) {
      return res.status(500).json({
        error: 'Failed to fetch logs',
        message: error.message
      });
    }

    res.json({
      logs: data,
      total: data.length
    });

  } catch (error) {
    console.error('Error fetching logs:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// GET /shopify/customers - Listar clientes do Shopify
router.get('/customers', async (req, res) => {
  try {
    const { limit = 50 } = req.query;

    const { data, error } = await supabase
      .from('shopify_customers')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(parseInt(limit));

    if (error) {
      return res.status(500).json({
        error: 'Failed to fetch customers',
        message: error.message
      });
    }

    res.json({
      customers: data,
      total: data.length
    });

  } catch (error) {
    console.error('Error fetching customers:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// GET /shopify/orders - Listar pedidos do Shopify
router.get('/orders', async (req, res) => {
  try {
    const { limit = 50 } = req.query;

    const { data, error } = await supabase
      .from('shopify_orders')
      .select(`
        *,
        customer:shopify_customers(id, name, email)
      `)
      .order('created_at', { ascending: false })
      .limit(parseInt(limit));

    if (error) {
      return res.status(500).json({
        error: 'Failed to fetch orders',
        message: error.message
      });
    }

    res.json({
      orders: data,
      total: data.length
    });

  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

export default router;