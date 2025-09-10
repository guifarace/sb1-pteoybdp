import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:3000';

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

// Test POST /stripe/checkout/session endpoint
async function testCreateCheckoutSession() {
  log('blue', '\n=== Testing POST /stripe/checkout/session ===');
  
  const testData = {
    store_id: '550e8400-e29b-41d4-a716-446655440001',
    plan_type: 'monthly'
  };
  
  try {
    const response = await fetch(`${BASE_URL}/stripe/checkout/session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testData)
    });
    
    const data = await response.json();
    
    if (response.status === 200) {
      log('green', `✅ POST /stripe/checkout/session - Status: ${response.status}`);
      log('blue', '📋 Checkout session response:');
      console.log(JSON.stringify(data, null, 2));
      
      // Verify response structure
      if (data.checkout_url && data.session_id) {
        log('green', '✅ Response contains checkout_url and session_id');
      } else {
        log('red', '❌ Response missing required fields');
      }
      
    } else {
      log('red', `❌ POST /stripe/checkout/session failed - Status: ${response.status}`);
      console.log('Error:', data);
    }
  } catch (error) {
    log('red', `❌ POST /stripe/checkout/session error: ${error.message}`);
  }
}

// Test POST /stripe/checkout/session with invalid data
async function testCreateCheckoutSessionValidation() {
  log('blue', '\n=== Testing POST /stripe/checkout/session validation ===');
  
  const invalidData = {
    store_id: '550e8400-e29b-41d4-a716-446655440001'
    // Missing plan_type intentionally
  };
  
  try {
    const response = await fetch(`${BASE_URL}/stripe/checkout/session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(invalidData)
    });
    
    const data = await response.json();
    
    if (response.status === 400) {
      log('green', `✅ Validation working - Status: ${response.status}`);
      log('yellow', `📋 Error: ${data.error}`);
    } else {
      log('red', `❌ Validation failed - Expected 400, got: ${response.status}`);
      console.log('Response:', data);
    }
  } catch (error) {
    log('red', `❌ Validation test error: ${error.message}`);
  }
}

// Test webhook endpoint (basic structure test)
async function testWebhookEndpoint() {
  log('blue', '\n=== Testing POST /stripe/webhook structure ===');
  
  try {
    const response = await fetch(`${BASE_URL}/stripe/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'stripe-signature': 'test_signature'
      },
      body: JSON.stringify({ test: 'data' })
    });
    
    const data = await response.json();
    
    // We expect this to fail signature verification, which is correct
    if (response.status === 400 && data.error && data.error.includes('signature')) {
      log('green', `✅ Webhook endpoint exists and validates signatures - Status: ${response.status}`);
      log('yellow', `📋 Expected signature validation error: ${data.error}`);
    } else {
      log('yellow', `⚠️  Unexpected webhook response - Status: ${response.status}`);
      console.log('Response:', data);
    }
  } catch (error) {
    log('red', `❌ Webhook test error: ${error.message}`);
  }
}

// Test server health
async function testHealth() {
  log('blue', '\n=== Testing server health ===');
  
  try {
    const response = await fetch(`${BASE_URL}/health`);
    const data = await response.json();
    
    if (response.ok) {
      log('green', `✅ Server health check - Status: ${response.status}`);
      log('blue', `📊 Service: ${data.service}`);
    } else {
      log('red', `❌ Health check failed - Status: ${response.status}`);
    }
  } catch (error) {
    log('red', `❌ Health check error: ${error.message}`);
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
async function runStripeTests() {
  log('blue', '🚀 Starting Stripe integration tests...\n');
  
  await testHealth();
  await testCreateCheckoutSession();
  await testCreateCheckoutSessionValidation();
  await testWebhookEndpoint();
  
  log('blue', '\n✨ Stripe integration tests completed!');
  log('yellow', '\n📝 Next steps:');
  log('yellow', '1. Configure your Stripe keys in .env file');
  log('yellow', '2. Create products and prices in Stripe Dashboard');
  log('yellow', '3. Set up webhook endpoint in Stripe Dashboard');
  log('yellow', '4. Test with real Stripe checkout flow');
}

// Main execution
(async () => {
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    log('red', '❌ Server is not running on http://localhost:3000');
    log('yellow', '💡 Please start the server with: npm run dev');
    process.exit(1);
  }
  
  await runStripeTests();
})();