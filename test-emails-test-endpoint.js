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

// Test GET /emails/test endpoint
async function testEmailsTest() {
  log('blue', '\n=== Testing GET /emails/test ===');
  
  try {
    const response = await fetch(`${BASE_URL}/emails/test`);
    const data = await response.json();
    
    if (response.ok) {
      log('green', `✅ GET /emails/test - Status: ${response.status}`);
      log('blue', '📋 Email template response:');
      console.log(JSON.stringify(data, null, 2));
      
      // Validate response structure
      const expectedFields = ['subject', 'body'];
      const actualFields = Object.keys(data);
      const hasAllFields = expectedFields.every(field => actualFields.includes(field));
      
      if (hasAllFields) {
        log('green', '✅ Response structure is correct');
        
        // Check if placeholders are present
        if (data.subject.includes('{child_name}') && data.body.includes('{phase}') && data.body.includes('{product_name}')) {
          log('green', '✅ Email template contains expected placeholders');
        } else {
          log('yellow', '⚠️  Some expected placeholders might be missing');
        }
      } else {
        log('red', '❌ Response structure is incorrect');
        log('yellow', `Expected fields: ${expectedFields.join(', ')}`);
        log('yellow', `Actual fields: ${actualFields.join(', ')}`);
      }
    } else {
      log('red', `❌ GET /emails/test failed - Status: ${response.status}`);
      console.log('Error:', data);
    }
  } catch (error) {
    log('red', `❌ GET /emails/test error: ${error.message}`);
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

// Run email test
async function runEmailTest() {
  log('blue', '🚀 Starting /emails/test endpoint test...\n');
  
  await testHealth();
  await testEmailsTest();
  
  log('blue', '\n✨ Email test completed!');
}

// Main execution
(async () => {
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    log('red', '❌ Server is not running on http://localhost:3000');
    log('yellow', '💡 Please start the server with: npm run dev');
    process.exit(1);
  }
  
  await runEmailTest();
})();