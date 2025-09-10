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

// Test GET /campaigns/logs without filters
async function testGetCampaignLogs() {
  log('blue', '\n=== Testing GET /campaigns/logs (no filters) ===');
  
  try {
    const response = await fetch(`${BASE_URL}/campaigns/logs`);
    const data = await response.json();
    
    if (response.ok) {
      log('green', `✅ GET /campaigns/logs - Status: ${response.status}`);
      log('yellow', `📊 Found ${data.total} campaign log records`);
      
      if (data.logs && data.logs.length > 0) {
        log('blue', '📋 Sample record:');
        console.log(JSON.stringify(data.logs[0], null, 2));
        
        // Validate response structure
        const sampleLog = data.logs[0];
        const expectedFields = ['id', 'child_id', 'products', 'email', 'status', 'created_at'];
        const actualFields = Object.keys(sampleLog);
        
        const hasAllFields = expectedFields.every(field => actualFields.includes(field));
        
        if (hasAllFields) {
          log('green', '✅ Response structure is correct');
        } else {
          log('red', '❌ Response structure is incorrect');
          log('yellow', `Expected fields: ${expectedFields.join(', ')}`);
          log('yellow', `Actual fields: ${actualFields.join(', ')}`);
        }
      } else {
        log('yellow', '⚠️  No campaign log records found in database');
      }
      
      // Validate metadata
      if (data.filters_applied) {
        log('green', '✅ Filters metadata included');
        log('blue', `📋 Applied filters: ${JSON.stringify(data.filters_applied, null, 2)}`);
      }
    } else {
      log('red', `❌ GET /campaigns/logs failed - Status: ${response.status}`);
      console.log('Error:', data);
    }
  } catch (error) {
    log('red', `❌ GET /campaigns/logs error: ${error.message}`);
  }
}

// Test GET /campaigns/logs with status filter
async function testGetCampaignLogsWithStatusFilter() {
  log('blue', '\n=== Testing GET /campaigns/logs with status filter ===');
  
  try {
    const response = await fetch(`${BASE_URL}/campaigns/logs?status=sent&limit=10`);
    const data = await response.json();
    
    if (response.ok) {
      log('green', `✅ GET /campaigns/logs?status=sent - Status: ${response.status}`);
      log('yellow', `📊 Found ${data.total} sent campaign records`);
      
      // Verify all returned records have status 'sent'
      if (data.logs && data.logs.length > 0) {
        const allSent = data.logs.every(log => log.status === 'sent');
        if (allSent) {
          log('green', '✅ Status filter working correctly');
        } else {
          log('red', '❌ Status filter not working - found non-sent records');
        }
      }
    } else {
      log('red', `❌ Status filter test failed - Status: ${response.status}`);
      console.log('Error:', data);
    }
  } catch (error) {
    log('red', `❌ Status filter test error: ${error.message}`);
  }
}

// Test GET /campaigns/logs with date filters
async function testGetCampaignLogsWithDateFilters() {
  log('blue', '\n=== Testing GET /campaigns/logs with date filters ===');
  
  const dateFrom = '2024-01-01';
  const dateTo = '2024-12-31';
  
  try {
    const response = await fetch(`${BASE_URL}/campaigns/logs?date_from=${dateFrom}&date_to=${dateTo}&limit=5`);
    const data = await response.json();
    
    if (response.ok) {
      log('green', `✅ GET /campaigns/logs with date filters - Status: ${response.status}`);
      log('yellow', `📊 Found ${data.total} records in date range`);
      
      // Verify filters are applied in metadata
      if (data.filters_applied.date_from === dateFrom && data.filters_applied.date_to === dateTo) {
        log('green', '✅ Date filters applied correctly');
      } else {
        log('red', '❌ Date filters not applied correctly in metadata');
      }
    } else {
      log('red', `❌ Date filter test failed - Status: ${response.status}`);
      console.log('Error:', data);
    }
  } catch (error) {
    log('red', `❌ Date filter test error: ${error.message}`);
  }
}

// Test invalid status filter
async function testInvalidStatusFilter() {
  log('blue', '\n=== Testing invalid status filter ===');
  
  try {
    const response = await fetch(`${BASE_URL}/campaigns/logs?status=invalid_status`);
    const data = await response.json();
    
    if (response.status === 400) {
      log('green', `✅ Invalid status validation working - Status: ${response.status}`);
      log('yellow', `📋 Error message: ${data.message}`);
      
      if (data.valid_statuses && Array.isArray(data.valid_statuses)) {
        log('green', `✅ Valid statuses provided: ${data.valid_statuses.join(', ')}`);
      }
    } else {
      log('red', `❌ Invalid status validation failed - Expected 400, got: ${response.status}`);
      console.log('Response:', data);
    }
  } catch (error) {
    log('red', `❌ Invalid status test error: ${error.message}`);
  }
}

// Test invalid date filter
async function testInvalidDateFilter() {
  log('blue', '\n=== Testing invalid date filter ===');
  
  try {
    const response = await fetch(`${BASE_URL}/campaigns/logs?date_from=invalid-date`);
    const data = await response.json();
    
    if (response.status === 400) {
      log('green', `✅ Invalid date validation working - Status: ${response.status}`);
      log('yellow', `📋 Error message: ${data.message}`);
    } else {
      log('red', `❌ Invalid date validation failed - Expected 400, got: ${response.status}`);
      console.log('Response:', data);
    }
  } catch (error) {
    log('red', `❌ Invalid date test error: ${error.message}`);
  }
}

// Test invalid child_id filter
async function testInvalidChildIdFilter() {
  log('blue', '\n=== Testing invalid child_id filter ===');
  
  try {
    const response = await fetch(`${BASE_URL}/campaigns/logs?child_id=invalid-uuid`);
    const data = await response.json();
    
    if (response.status === 400) {
      log('green', `✅ Invalid child_id validation working - Status: ${response.status}`);
      log('yellow', `📋 Error message: ${data.message}`);
    } else {
      log('red', `❌ Invalid child_id validation failed - Expected 400, got: ${response.status}`);
      console.log('Response:', data);
    }
  } catch (error) {
    log('red', `❌ Invalid child_id test error: ${error.message}`);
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
async function runCampaignLogsTests() {
  log('blue', '🚀 Starting campaign logs endpoint tests...\n');
  
  await testHealth();
  await testGetCampaignLogs();
  await testGetCampaignLogsWithStatusFilter();
  await testGetCampaignLogsWithDateFilters();
  await testInvalidStatusFilter();
  await testInvalidDateFilter();
  await testInvalidChildIdFilter();
  
  log('blue', '\n✨ Campaign logs tests completed!');
  log('yellow', '\n📝 Available filters:');
  log('yellow', '• child_id: UUID of specific child');
  log('yellow', '• status: sent, failed, or pending');
  log('yellow', '• date_from: ISO date string (e.g., 2024-01-15)');
  log('yellow', '• date_to: ISO date string (e.g., 2024-01-31)');
  log('yellow', '• limit: Number of records (1-1000, default: 50)');
}

// Main execution
(async () => {
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    log('red', '❌ Server is not running on http://localhost:3000');
    log('yellow', '💡 Please start the server with: npm run dev');
    process.exit(1);
  }
  
  await runCampaignLogsTests();
})();