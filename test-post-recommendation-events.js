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

// Test POST /recommendation_events endpoint
async function testPostRecommendationEvents() {
  log('blue', '\n=== Testing POST /recommendation_events ===');
  
  // Generate test data
  const testEvent = {
    child_id: '550e8400-e29b-41d4-a716-446655440001',
    product_id: '550e8400-e29b-41d4-a716-446655440002',
    event_type: 'size_recommendation',
    sent_at: new Date().toISOString(),
    status: 'sent'
  };
  
  try {
    const response = await fetch(`${BASE_URL}/recommendation_events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testEvent)
    });
    
    const data = await response.json();
    
    if (response.status === 201) {
      log('green', `✅ POST /recommendation_events - Status: ${response.status}`);
      log('blue', '📋 Created recommendation event record:');
      console.log(JSON.stringify(data, null, 2));
      
      // Verify response structure
      const expectedFields = ['id', 'child_id', 'product_id', 'event_type', 'sent_at', 'status'];
      const actualFields = Object.keys(data);
      const hasAllFields = expectedFields.every(field => actualFields.includes(field));
      
      if (hasAllFields) {
        log('green', '✅ Response structure is correct');
      } else {
        log('red', '❌ Response structure is incorrect');
        log('yellow', `Expected fields: ${expectedFields.join(', ')}`);
        log('yellow', `Actual fields: ${actualFields.join(', ')}`);
      }
      
      return data.id; // Return ID for potential future tests
    } else {
      log('red', `❌ POST /recommendation_events failed - Status: ${response.status}`);
      console.log('Error:', data);
    }
  } catch (error) {
    log('red', `❌ POST /recommendation_events error: ${error.message}`);
  }
  
  return null;
}

// Test POST with missing fields
async function testPostRecommendationEventsValidation() {
  log('blue', '\n=== Testing POST /recommendation_events validation ===');
  
  const invalidEvent = {
    child_id: '550e8400-e29b-41d4-a716-446655440001',
    event_type: 'size_recommendation'
    // Missing product_id intentionally
  };
  
  try {
    const response = await fetch(`${BASE_URL}/recommendation_events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(invalidEvent)
    });
    
    const data = await response.json();
    
    if (response.status === 400) {
      log('green', `✅ POST validation working - Status: ${response.status}`);
      log('yellow', `📋 Missing fields detected: ${data.missing_fields?.join(', ')}`);
    } else {
      log('red', `❌ POST validation failed - Expected 400, got: ${response.status}`);
      console.log('Response:', data);
    }
  } catch (error) {
    log('red', `❌ POST validation test error: ${error.message}`);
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
async function runTests() {
  log('blue', '🚀 Starting POST /recommendation_events endpoint tests...\n');
  
  await testHealth();
  await testPostRecommendationEvents();
  await testPostRecommendationEventsValidation();
  
  log('blue', '\n✨ Tests completed!');
}

// Main execution
(async () => {
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    log('red', '❌ Server is not running on http://localhost:3000');
    log('yellow', '💡 Please start the server with: npm run dev');
    process.exit(1);
  }
  
  await runTests();
})();