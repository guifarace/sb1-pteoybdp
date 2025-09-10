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

// Test DELETE /children/:id endpoint
async function testDeleteChildren() {
  log('blue', '\n=== Testing DELETE /children/:id ===');
  
  // First, create a child to delete
  const testChild = {
    customer_id: '550e8400-e29b-41d4-a716-446655440001',
    store_id: '550e8400-e29b-41d4-a716-446655440002',
    pseudo_id: `test_child_delete_${Date.now()}`,
    gender: 'female',
    birth_date: '2020-01-15',
    height_cm: 105,
    weight_kg: 18,
    clothing_size: '4',
    shoe_size: '26'
  };
  
  try {
    // Create child first
    log('yellow', '📝 Creating child for delete test...');
    const createResponse = await fetch(`${BASE_URL}/children`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testChild)
    });
    
    if (!createResponse.ok) {
      log('red', '❌ Failed to create child for DELETE test');
      return;
    }
    
    const createdChild = await createResponse.json();
    log('green', `✅ Created child with ID: ${createdChild.id}`);
    
    // Now delete the child
    log('yellow', '🗑️  Deleting child...');
    const deleteResponse = await fetch(`${BASE_URL}/children/${createdChild.id}`, {
      method: 'DELETE'
    });
    
    const deleteResult = await deleteResponse.json();
    
    if (deleteResponse.status === 200) {
      log('green', `✅ DELETE /children/:id - Status: ${deleteResponse.status}`);
      log('blue', '📋 Delete response:');
      console.log(JSON.stringify(deleteResult, null, 2));
      
      // Verify the child was actually deleted by trying to fetch it
      log('yellow', '🔍 Verifying deletion...');
      const verifyResponse = await fetch(`${BASE_URL}/children`);
      const allChildren = await verifyResponse.json();
      const deletedChildExists = allChildren.some(child => child.id === createdChild.id);
      
      if (!deletedChildExists) {
        log('green', '✅ Child successfully removed from database');
      } else {
        log('red', '❌ Child still exists in database');
      }
      
    } else {
      log('red', `❌ DELETE /children/:id failed - Status: ${deleteResponse.status}`);
      console.log('Error:', deleteResult);
    }
    
  } catch (error) {
    log('red', `❌ DELETE /children/:id error: ${error.message}`);
  }
}

// Test DELETE with invalid ID
async function testDeleteChildrenNotFound() {
  log('blue', '\n=== Testing DELETE /children/:id with invalid ID ===');
  
  const invalidId = '550e8400-e29b-41d4-a716-446655440999';
  
  try {
    const response = await fetch(`${BASE_URL}/children/${invalidId}`, {
      method: 'DELETE'
    });
    
    const data = await response.json();
    
    if (response.status === 404) {
      log('green', `✅ DELETE 404 handling working - Status: ${response.status}`);
      log('yellow', `📋 Error message: ${data.message}`);
    } else {
      log('red', `❌ DELETE 404 handling failed - Expected 404, got: ${response.status}`);
      console.log('Response:', data);
    }
  } catch (error) {
    log('red', `❌ DELETE 404 test error: ${error.message}`);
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

// Run DELETE tests
async function runDeleteTests() {
  log('blue', '🚀 Starting DELETE endpoint tests...\n');
  
  await testDeleteChildren();
  await testDeleteChildrenNotFound();
  
  log('blue', '\n✨ DELETE tests completed!');
}

// Main execution
(async () => {
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    log('red', '❌ Server is not running on http://localhost:3000');
    log('yellow', '💡 Please start the server with: npm run dev');
    process.exit(1);
  }
  
  await runDeleteTests();
})();