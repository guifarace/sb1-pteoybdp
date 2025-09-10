import fetch from 'node-fetch';
import crypto from 'crypto';

const BASE_URL = 'http://localhost:3000';
const WEBHOOK_SECRET = 'test_webhook_secret'; // Use your actual webhook secret

// Colors for console output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m'
};

function log(color, message) {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

// Function to generate HMAC signature
function generateHmacSignature(payload, secret) {
  return crypto
    .createHmac('sha256', secret)
    .update(payload, 'utf8')
    .digest('base64');
}

// Test customer webhook
async function testCustomerWebhook() {
  log('blue', '\n=== Testing POST /shopify/webhook/customers ===');
  
  const customerPayload = {
    id: 123456789,
    email: "john.doe@example.com",
    first_name: "John",
    last_name: "Doe",
    tags: "child_001, premium, vip",
    created_at: "2024-01-15T10:30:00Z",
    updated_at: "2024-01-15T10:30:00Z"
  };

  const payloadString = JSON.stringify(customerPayload);
  const hmacSignature = generateHmacSignature(payloadString, WEBHOOK_SECRET);

  try {
    const response = await fetch(`${BASE_URL}/shopify/webhook/customers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Hmac-Sha256': hmacSignature
      },
      body: payloadString
    });

    const data = await response.json();

    if (response.ok) {
      log('green', `✅ Customer webhook - Status: ${response.status}`);
      log('blue', '📋 Response:');
      console.log(JSON.stringify(data, null, 2));
    } else {
      log('red', `❌ Customer webhook failed - Status: ${response.status}`);
      console.log('Error:', data);
    }
  } catch (error) {
    log('red', `❌ Customer webhook error: ${error.message}`);
  }
}

// Test order webhook
async function testOrderWebhook() {
  log('blue', '\n=== Testing POST /shopify/webhook/orders ===');
  
  const orderPayload = {
    id: 987654321,
    customer: {
      id: 123456789,
      email: "john.doe@example.com"
    },
    total_price: "99.99",
    currency: "USD",
    financial_status: "paid",
    created_at: "2024-01-15T11:00:00Z",
    line_items: [
      {
        id: 1,
        product_id: 111,
        title: "Kids T-Shirt",
        quantity: 2,
        price: "49.99"
      }
    ]
  };

  const payloadString = JSON.stringify(orderPayload);
  const hmacSignature = generateHmacSignature(payloadString, WEBHOOK_SECRET);

  try {
    const response = await fetch(`${BASE_URL}/shopify/webhook/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Hmac-Sha256': hmacSignature
      },
      body: payloadString
    });

    const data = await response.json();

    if (response.ok) {
      log('green', `✅ Order webhook - Status: ${response.status}`);
      log('blue', '📋 Response:');
      console.log(JSON.stringify(data, null, 2));
    } else {
      log('red', `❌ Order webhook failed - Status: ${response.status}`);
      console.log('Error:', data);
    }
  } catch (error) {
    log('red', `❌ Order webhook error: ${error.message}`);
  }
}

// Test invalid HMAC
async function testInvalidHmac() {
  log('blue', '\n=== Testing Invalid HMAC ===');
  
  const payload = { test: "invalid_hmac" };
  const payloadString = JSON.stringify(payload);

  try {
    const response = await fetch(`${BASE_URL}/shopify/webhook/customers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Hmac-Sha256': 'invalid_signature'
      },
      body: payloadString
    });

    const data = await response.json();

    if (response.status === 401) {
      log('green', `✅ HMAC validation working - Status: ${response.status}`);
      log('yellow', `📋 Error: ${data.error}`);
    } else {
      log('red', `❌ HMAC validation failed - Expected 401, got: ${response.status}`);
      console.log('Response:', data);
    }
  } catch (error) {
    log('red', `❌ HMAC test error: ${error.message}`);
  }
}

// Test GET endpoints
async function testGetEndpoints() {
  log('blue', '\n=== Testing GET endpoints ===');
  
  // Test logs endpoint
  try {
    const logsResponse = await fetch(`${BASE_URL}/shopify/logs?limit=5`);
    const logsData = await logsResponse.json();
    
    if (logsResponse.ok) {
      log('green', `✅ GET /shopify/logs - Status: ${logsResponse.status}`);
      log('yellow', `📊 Found ${logsData.total} log entries`);
    } else {
      log('red', `❌ GET /shopify/logs failed - Status: ${logsResponse.status}`);
    }
  } catch (error) {
    log('red', `❌ GET /shopify/logs error: ${error.message}`);
  }

  // Test customers endpoint
  try {
    const customersResponse = await fetch(`${BASE_URL}/shopify/customers?limit=5`);
    const customersData = await customersResponse.json();
    
    if (customersResponse.ok) {
      log('green', `✅ GET /shopify/customers - Status: ${customersResponse.status}`);
      log('yellow', `📊 Found ${customersData.total} customers`);
    } else {
      log('red', `❌ GET /shopify/customers failed - Status: ${customersResponse.status}`);
    }
  } catch (error) {
    log('red', `❌ GET /shopify/customers error: ${error.message}`);
  }

  // Test orders endpoint
  try {
    const ordersResponse = await fetch(`${BASE_URL}/shopify/orders?limit=5`);
    const ordersData = await ordersResponse.json();
    
    if (ordersResponse.ok) {
      log('green', `✅ GET /shopify/orders - Status: ${ordersResponse.status}`);
      log('yellow', `📊 Found ${ordersData.total} orders`);
    } else {
      log('red', `❌ GET /shopify/orders failed - Status: ${ordersResponse.status}`);
    }
  } catch (error) {
    log('red', `❌ GET /shopify/orders error: ${error.message}`);
  }
}

// Check if server is running
async function checkServer() {
  try {
    await fetch(`${BASE_URL}/health`);
    return true;
  } catch (error) {
    return false;
  }
}

// Run all tests
async function runShopifyTests() {
  log('blue', '🚀 Starting Shopify webhook tests...\n');
  
  await testCustomerWebhook();
  await testOrderWebhook();
  await testInvalidHmac();
  await testGetEndpoints();
  
  log('blue', '\n✨ Shopify webhook tests completed!');
  log('yellow', '\n📝 Next steps:');
  log('yellow', '1. Configure SHOPIFY_WEBHOOK_SECRET in your .env file');
  log('yellow', '2. Set up webhooks in Shopify Admin pointing to your endpoints');
  log('yellow', '3. Test with real Shopify webhook events');
}

// Main execution
(async () => {
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    log('red', '❌ Server is not running on http://localhost:3000');
    log('yellow', '💡 Please start the server with: npm run dev');
    process.exit(1);
  }
  
  await runShopifyTests();
})();