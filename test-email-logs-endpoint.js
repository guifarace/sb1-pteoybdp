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

// Test GET /email_logs endpoint
async function testGetEmailLogs() {
  log('blue', '\n=== Testing GET /email_logs ===');
  
  try {
    const response = await fetch(`${BASE_URL}/email_logs`);
    const data = await response.json();
    
    if (response.ok) {
      log('green', `✅ GET /email_logs - Status: ${response.status}`);
      log('yellow', `📊 Found ${data.length} email log records`);
      
      if (data.length > 0) {
        log('blue', '📋 Sample record:');
        console.log(JSON.stringify(data[0], null, 2));
        
        // Validate response structure
        const sampleEmailLog = data[0];
        const expectedFields = ['id', 'store_id', 'customer_id', 'child_id', 'recommendation_event_id', 'subject', 'body', 'status', 'sent_at'];
        const actualFields = Object.keys(sampleEmailLog);
        
        const hasAllFields = expectedFields.every(field => actualFields.includes(field));
        
        if (hasAllFields) {
          log('green', '✅ Response structure is correct');
        } else {
          log('red', '❌ Response structure is incorrect');
          log('yellow', `Expected fields: ${expectedFields.join(', ')}`);
          log('yellow', `Actual fields: ${actualFields.join(', ')}`);
        }
      } else {
        log('yellow', '⚠️  No email log records found in database');
      }
    } else {
      log('red', `❌ GET /email_logs failed - Status: ${response.status}`);
      console.log('Error:', data);
    }
  } catch (error) {
    log('red', `❌ GET /email_logs error: ${error.message}`);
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

// Run email logs tests
async function runEmailLogsTests() {
  log('blue', '🚀 Starting email logs endpoint tests...\n');
  
  await testHealth();
  await testGetEmailLogs();
  
  log('blue', '\n✨ Email logs tests completed!');
}

// Main execution
(async () => {
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    log('red', '❌ Server is not running on http://localhost:3000');
    log('yellow', '💡 Please start the server with: npm run dev');
    process.exit(1);
  }
  
  await runEmailLogsTests();
})();