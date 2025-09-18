const fetch = require('node-fetch');

const API_BASE_URL = 'http://localhost:8080';

async function testTenantAPI() {
  try {
    console.log('Testing Tenant API endpoints...\n');

    // Test 1: Check if server is running
    console.log('1. Testing server connectivity...');
    try {
      const response = await fetch(`${API_BASE_URL}/actuator/health`);
      if (response.ok) {
        console.log('✅ Server is running');
      } else {
        console.log('❌ Server responded with status:', response.status);
      }
    } catch (error) {
      console.log('❌ Cannot connect to server:', error.message);
      return;
    }

    // Test 2: Test /bills/my-bills endpoint (should work for authenticated users)
    console.log('\n2. Testing /bills/my-bills endpoint...');
    try {
      const response = await fetch(`${API_BASE_URL}/bills/my-bills`);
      console.log('Response status:', response.status);
      console.log('Response headers:', response.headers.get('content-type'));
      
      if (response.status === 401) {
        console.log('✅ Endpoint requires authentication (expected)');
      } else if (response.status === 200) {
        const data = await response.json();
        console.log('✅ Endpoint accessible, data:', data);
      } else {
        console.log('❌ Unexpected response:', response.status);
      }
    } catch (error) {
      console.log('❌ Error testing endpoint:', error.message);
    }

    // Test 3: Test /bills/my-bills/filter endpoint
    console.log('\n3. Testing /bills/my-bills/filter endpoint...');
    try {
      const response = await fetch(`${API_BASE_URL}/bills/my-bills/filter`);
      console.log('Response status:', response.status);
      
      if (response.status === 401) {
        console.log('✅ Endpoint requires authentication (expected)');
      } else if (response.status === 200) {
        const data = await response.json();
        console.log('✅ Endpoint accessible, data:', data);
      } else {
        console.log('❌ Unexpected response:', response.status);
      }
    } catch (error) {
      console.log('❌ Error testing endpoint:', error.message);
    }

    // Test 4: Test /bills/my-stats endpoint
    console.log('\n4. Testing /bills/my-stats endpoint...');
    try {
      const response = await fetch(`${API_BASE_URL}/bills/my-stats`);
      console.log('Response status:', response.status);
      
      if (response.status === 401) {
        console.log('✅ Endpoint requires authentication (expected)');
      } else if (response.status === 200) {
        const data = await response.json();
        console.log('✅ Endpoint accessible, data:', data);
      } else {
        console.log('❌ Unexpected response:', response.status);
      }
    } catch (error) {
      console.log('❌ Error testing endpoint:', error.message);
    }

    // Test 5: Test /bills/my-payments endpoint
    console.log('\n5. Testing /bills/my-payments endpoint...');
    try {
      const response = await fetch(`${API_BASE_URL}/bills/my-payments`);
      console.log('Response status:', response.status);
      
      if (response.status === 401) {
        console.log('✅ Endpoint requires authentication (expected)');
      } else if (response.status === 200) {
        const data = await response.json();
        console.log('✅ Endpoint accessible, data:', data);
      } else {
        console.log('❌ Unexpected response:', response.status);
      }
    } catch (error) {
      console.log('❌ Error testing endpoint:', error.message);
    }

    console.log('\n✅ API testing completed!');
    console.log('\nNote: All endpoints should return 401 (Unauthorized) when called without authentication,');
    console.log('which means the security is working properly.');

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testTenantAPI(); 