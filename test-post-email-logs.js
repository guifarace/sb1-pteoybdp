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

// Test POST /email_logs endpoint
async function testPostEmailLogs() {
  log('blue', '\n=== Testing POST /email_logs ===');
  
  // Generate test data
  const testEmailLog = {
    store_id: '550e8400-e29b-41d4-a716-446655440001',
    customer_id: '550e8400-e29b-41d4-a716-446655440002',
    child_id: '550e8400-e29b-41d4-a716-446655440003',
    recommendation_event_id: '550e8400-e29b-41d4-a716-446655440004',
    subject: `Test Email Subject ${Date.now()}`,
    body: 'This is a test email body with product recommendations for your child.',
    status: 'sent',
    sent_at: new Date().toISOString()
  };
  
  try {
    const response = await fetch(`${BASE_URL}/email_logs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testEmailLog)
    });
    
    const data = await response.json();
    
    if (response.status === 201) {
      log('green', `✅ POST /email_logs - Status: ${response.status}`);
      log('blue', '📋 Created email log record:');
      console.log(JSON.stringify(data, null, 2));
      
      // Verify response structure
      const expectedFields = ['id', 'store_id', 'customer_id', 'child_id', 'recommendation_event_id', 'subject', 'body', 'status', 'sent_at'];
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
      log('red', `❌ POST /email_logs failed - Status: ${response.status}`);
      console.log('Error:', data);
    }
  } catch (error) {
    log('red', `❌ POST /email_logs error: ${error.message}`);
  }
  
  return null;
}

// Test POST with missing fields
async function testPostEmailLogsValidation() {
  log('blue', '\n=== Testing POST /email_logs validation ===');
  
  const invalidEmailLog = {
    store_id: '550e8400-e29b-41d4-a716-446655440001',
    subject: 'Test Subject'
    // Missing customer_id and body intentionally
  };
  
  try {
    const response = await fetch(`${BASE_URL}/email_logs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(invalidEmailLog)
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
  log('blue', '🚀 Starting POST /email_logs endpoint tests...\n');
  
  await testHealth();
  await testPostEmailLogs();
  await testPostEmailLogsValidation();
  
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