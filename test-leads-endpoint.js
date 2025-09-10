```javascript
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
  console.log(\`${colors[color]}${message}${colors.reset}`);
}

// Test POST /leads endpoint - successful subscription
async function testPostLeadsSuccess() {
  log('blue', '\n=== Testing POST /leads - Successful Subscription ===');
  
  const testEmail = \`test_success_${Date.now()}@example.com`;
  
  try {
    const response = await fetch(\`${BASE_URL}/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email: testEmail })
    });
    
    const data = await response.json();
    
    if (response.status === 201) {
      log('green', `✅ POST /leads success - Status: ${response.status}`);
      log('blue', '📋 Response:', data);
    } else {
      log('red', `❌ POST /leads failed - Expected 201, got: ${response.status}`);
      console.log('Error:', data);
    }
  } catch (error) {
    log('red', `❌ POST /leads error: ${error.message}`);
  }
}

// Test POST /leads endpoint - duplicate email
async function testPostLeadsDuplicate() {
  log('blue', '\n=== Testing POST /leads - Duplicate Email ===');
  
  const duplicateEmail = `test_duplicate@example.com`; // Use a fixed email for duplication
  
  // First, subscribe the email
  await fetch(`${BASE_URL}/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: duplicateEmail })
  });

  // Now, try to subscribe the same email again
  try {
    const response = await fetch(`${BASE_URL}/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email: duplicateEmail })
    });
    
    const data = await response.json();
    
    if (response.status === 409) { // 409 Conflict for duplicate
      log('green', `✅ POST /leads duplicate handling working - Status: ${response.status}`);
      log('yellow', `📋 Error message: ${data.message}`);
    } else {
      log('red', `❌ POST /leads duplicate failed - Expected 409, got: ${response.status}`);
      console.log('Response:', data);
    }
  } catch (error) {
    log('red', `❌ POST /leads duplicate error: ${error.message}`);
  }
}

// Test POST /leads endpoint - invalid email format
async function testPostLeadsInvalidEmail() {
  log('blue', '\n=== Testing POST /leads - Invalid Email Format ===');
  
  const invalidEmail = 'invalid-email';
  
  try {
    const response = await fetch(`${BASE_URL}/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email: invalidEmail })
    });
    
    const data = await response.json();
    
    if (response.status === 400) {
      log('green', `✅ POST /leads invalid email handling working - Status: ${response.status}`);
      log('yellow', `📋 Error message: ${data.message}`);
    } else {
      log('red', `❌ POST /leads invalid email failed - Expected 400, got: ${response.status}`);
      console.log('Response:', data);
    }
  } catch (error) {
    log('red', `❌ POST /leads invalid email error: ${error.message}`);
  }
}

// Test POST /leads endpoint - missing email
async function testPostLeadsMissingEmail() {
  log('blue', '\n=== Testing POST /leads - Missing Email ===');
  
  try {
    const response = await fetch(`${BASE_URL}/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({}) // Empty body
    });
    
    const data = await response.json();
    
    if (response.status === 400) {
      log('green', `✅ POST /leads missing email handling working - Status: ${response.status}`);
      log('yellow', `📋 Error message: ${data.message}`);
    } else {
      log('red', `❌ POST /leads missing email failed - Expected 400, got: ${response.status}`);
      console.log('Response:', data);
    }
  } catch (error) {
    log('red', `❌ POST /leads missing email error: ${error.message}`);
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
async function runLeadsTests() {
  log('blue', '🚀 Starting /leads endpoint tests...\n');
  
  await testPostLeadsSuccess();
  await testPostLeadsDuplicate();
  await testPostLeadsInvalidEmail();
  await testPostLeadsMissingEmail();
  
  log('blue', '\n✨ /leads tests completed!');
}

// Main execution
(async () => {
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    log('red', '❌ Server is not running on http://localhost:3000');
    log('yellow', '💡 Please start the server with: npm run dev');
    process.exit(1);
  }
  
  await runLeadsTests();
})();
```