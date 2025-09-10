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

// Test GET /children endpoint
async function testGetChildren() {
  log('blue', '\n=== Testing GET /children ===');
  
  try {
    const response = await fetch(`${BASE_URL}/children`);
    const data = await response.json();
    
    if (response.ok) {
      log('green', `✅ GET /children - Status: ${response.status}`);
      log('yellow', `📊 Found ${data.length} children records`);
      
      if (data.length > 0) {
        log('blue', '📋 Sample record:');
        console.log(JSON.stringify(data[0], null, 2));
      } else {
        log('yellow', '⚠️  No children records found in database');
      }
    } else {
      log('red', `❌ GET /children failed - Status: ${response.status}`);
      console.log('Error:', data);
    }
  } catch (error) {
    log('red', `❌ GET /children error: ${error.message}`);
  }
}

// Test POST /children endpoint
async function testPostChildren() {
  log('blue', '\n=== Testing POST /children ===');
  
  // Generate test data
  const testChild = {
    customer_id: '550e8400-e29b-41d4-a716-446655440001',
    store_id: '550e8400-e29b-41d4-a716-446655440002',
    pseudo_id: `test_child_${Date.now()}`,
    gender: 'female',
    birth_date: '2018-03-15',
    height_cm: 115,
    weight_kg: 22,
    clothing_size: '8',
    shoe_size: '30'
  };
  
  try {
    const response = await fetch(`${BASE_URL}/children`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testChild)
    });
    
    const data = await response.json();
    
    if (response.status === 201) {
      log('green', `✅ POST /children - Status: ${response.status}`);
      log('blue', '📋 Created child record:');
      console.log(JSON.stringify(data, null, 2));
      return data.id; // Return ID for potential future tests
    } else {
      log('red', `❌ POST /children failed - Status: ${response.status}`);
      console.log('Error:', data);
    }
  } catch (error) {
    log('red', `❌ POST /children error: ${error.message}`);
  }
  
  return null;
}

// Test POST with missing fields
async function testPostChildrenValidation() {
  log('blue', '\n=== Testing POST /children validation ===');
  
  const invalidChild = {
    pseudo_id: 'test_invalid',
    gender: 'male'
    // Missing required fields intentionally
  };
  
  try {
    const response = await fetch(`${BASE_URL}/children`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(invalidChild)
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

// Run all tests
async function runTests() {
  log('blue', '🚀 Starting API endpoint tests...\n');
  
  await testHealth();
  await testGetChildren();
  await testPostChildren();
  await testPostChildrenValidation();
  
  log('blue', '\n✨ Tests completed!');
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