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

// Test PUT /children/:id endpoint
async function testPutChildren() {
  log('blue', '\n=== Testing PUT /children/:id ===');
  
  // First, create a child to update
  const testChild = {
    customer_id: '550e8400-e29b-41d4-a716-446655440001',
    store_id: '550e8400-e29b-41d4-a716-446655440002',
    pseudo_id: `test_child_put_${Date.now()}`,
    gender: 'male',
    birth_date: '2019-05-10',
    height_cm: 110,
    weight_kg: 20,
    clothing_size: '6',
    shoe_size: '28'
  };
  
  try {
    // Create child first
    log('yellow', '📝 Creating child for update test...');
    const createResponse = await fetch(`${BASE_URL}/children`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testChild)
    });
    
    if (!createResponse.ok) {
      log('red', '❌ Failed to create child for PUT test');
      return;
    }
    
    const createdChild = await createResponse.json();
    log('green', `✅ Created child with ID: ${createdChild.id}`);
    
    // Now update the child
    const updateData = {
      height_cm: 115,
      weight_kg: 22,
      clothing_size: '8',
      shoe_size: '30'
    };
    
    log('yellow', '🔄 Updating child data...');
    const updateResponse = await fetch(`${BASE_URL}/children/${createdChild.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updateData)
    });
    
    const updatedChild = await updateResponse.json();
    
    if (updateResponse.ok) {
      log('green', `✅ PUT /children/:id - Status: ${updateResponse.status}`);
      log('blue', '📋 Updated child record:');
      console.log(JSON.stringify(updatedChild, null, 2));
      
      // Verify the updates
      log('yellow', '🔍 Verifying updates:');
      console.log(`Height: ${testChild.height_cm} → ${updatedChild.height_cm}`);
      console.log(`Weight: ${testChild.weight_kg} → ${updatedChild.weight_kg}`);
      console.log(`Clothing Size: ${testChild.clothing_size} → ${updatedChild.clothing_size}`);
      console.log(`Shoe Size: ${testChild.shoe_size} → ${updatedChild.shoe_size}`);
      
    } else {
      log('red', `❌ PUT /children/:id failed - Status: ${updateResponse.status}`);
      console.log('Error:', updatedChild);
    }
    
  } catch (error) {
    log('red', `❌ PUT /children/:id error: ${error.message}`);
  }
}

// Test PUT with invalid ID
async function testPutChildrenNotFound() {
  log('blue', '\n=== Testing PUT /children/:id with invalid ID ===');
  
  const updateData = {
    height_cm: 120,
    weight_kg: 25
  };
  
  const invalidId = '550e8400-e29b-41d4-a716-446655440999';
  
  try {
    const response = await fetch(`${BASE_URL}/children/${invalidId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updateData)
    });
    
    const data = await response.json();
    
    if (response.status === 404) {
      log('green', `✅ PUT 404 handling working - Status: ${response.status}`);
      log('yellow', `📋 Error message: ${data.message}`);
    } else {
      log('red', `❌ PUT 404 handling failed - Expected 404, got: ${response.status}`);
      console.log('Response:', data);
    }
  } catch (error) {
    log('red', `❌ PUT 404 test error: ${error.message}`);
  }
}

// Test PUT with no fields
async function testPutChildrenValidation() {
  log('blue', '\n=== Testing PUT /children/:id validation ===');
  
  // First get an existing child ID
  try {
    const getResponse = await fetch(`${BASE_URL}/children`);
    const children = await getResponse.json();
    
    if (!children.length) {
      log('yellow', '⚠️  No children found for validation test');
      return;
    }
    
    const childId = children[0].id;
    
    // Try to update with no fields
    const response = await fetch(`${BASE_URL}/children/${childId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({})
    });
    
    const data = await response.json();
    
    if (response.status === 400) {
      log('green', `✅ PUT validation working - Status: ${response.status}`);
      log('yellow', `📋 Error: ${data.error}`);
    } else {
      log('red', `❌ PUT validation failed - Expected 400, got: ${response.status}`);
      console.log('Response:', data);
    }
  } catch (error) {
    log('red', `❌ PUT validation test error: ${error.message}`);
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

// Run PUT tests
async function runPutTests() {
  log('blue', '🚀 Starting PUT endpoint tests...\n');
  
  await testPutChildren();
  await testPutChildrenNotFound();
  await testPutChildrenValidation();
  
  log('blue', '\n✨ PUT tests completed!');
}

// Main execution
(async () => {
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    log('red', '❌ Server is not running on http://localhost:3000');
    log('yellow', '💡 Please start the server with: npm run dev');
    process.exit(1);
  }
  
  await runPutTests();
})();