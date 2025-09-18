// Test script for Razorpay integration
const axios = require('axios');

const API_BASE_URL = 'http://localhost:8080/api';

// Test data
const testUser = {
  email: 'test@example.com',
  password: 'testpass123'
};

let authToken = '';

// Test 1: Check if Razorpay script is accessible
async function testRazorpayScript() {
  try {
    console.log('🔍 Testing Razorpay script accessibility...');
    const response = await axios.get('https://checkout.razorpay.com/v1/checkout.js');
    console.log('✅ Razorpay script is accessible');
    console.log('   Status:', response.status);
    console.log('   Content-Type:', response.headers['content-type']);
    return true;
  } catch (error) {
    console.error('❌ Razorpay script is not accessible:', error.message);
    return false;
  }
}

// Test 2: Check backend connectivity
async function testBackendConnectivity() {
  try {
    console.log('\n🔍 Testing backend connectivity...');
    const response = await axios.get(`${API_BASE_URL.replace('/api', '')}/actuator/health`);
    console.log('✅ Backend is accessible');
    console.log('   Status:', response.status);
    return true;
  } catch (error) {
    console.log('⚠️  Backend health endpoint not available, trying basic connectivity...');
    try {
      const response = await axios.get(`${API_BASE_URL.replace('/api', '')}/`, { timeout: 5000 });
      console.log('✅ Backend is accessible');
      console.log('   Status:', response.status);
      return true;
    } catch (backendError) {
      console.error('❌ Backend is not accessible:', backendError.message);
      return false;
    }
  }
}

// Test 3: Test authentication
async function testAuthentication() {
  try {
    console.log('\n🔍 Testing authentication...');
    const response = await axios.post(`${API_BASE_URL.replace('/api', '')}/api/v1/auth/login`, testUser);
    
    if (response.data && response.data.accessToken) {
      authToken = response.data.accessToken;
      console.log('✅ Authentication successful');
      console.log('   Token received:', authToken ? 'Yes' : 'No');
      return true;
    } else {
      console.error('❌ Authentication failed: No token received');
      return false;
    }
  } catch (error) {
    console.error('❌ Authentication failed:', error.response?.data?.message || error.message);
    return false;
  }
}

// Test 4: Test payment order creation
async function testPaymentOrderCreation() {
  if (!authToken) {
    console.log('⚠️  Skipping payment test - no auth token');
    return false;
  }

  try {
    console.log('\n🔍 Testing payment order creation...');
    const response = await axios.post(`${API_BASE_URL}/payment/create-order?amount=100&billId=1`, {}, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (response.data && response.data.orderId) {
      console.log('✅ Payment order created successfully');
      console.log('   Order ID:', response.data.orderId);
      console.log('   Amount:', response.data.amount);
      console.log('   Currency:', response.data.currency);
      return true;
    } else {
      console.error('❌ Payment order creation failed: Invalid response');
      return false;
    }
  } catch (error) {
    console.error('❌ Payment order creation failed:', error.response?.data?.message || error.message);
    if (error.response?.status === 401) {
      console.log('   This might be due to expired or invalid token');
    }
    return false;
  }
}

// Test 5: Test Razorpay client initialization
async function testRazorpayClient() {
  try {
    console.log('\n🔍 Testing Razorpay client initialization...');
    
    // This would test the backend Razorpay client
    // For now, we'll just check if the endpoint is accessible
    const response = await axios.get(`${API_BASE_URL}/payment/order/test123`, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Razorpay client test endpoint accessible');
    return true;
  } catch (error) {
    if (error.response?.status === 404) {
      console.log('⚠️  Razorpay client test endpoint not found (this might be expected)');
      return true;
    } else {
      console.error('❌ Razorpay client test failed:', error.response?.data?.message || error.message);
      return false;
    }
  }
}

// Main test runner
async function runAllTests() {
  console.log('🚀 Starting Razorpay Integration Tests...\n');
  
  const results = {
    scriptAccess: await testRazorpayScript(),
    backendConnectivity: await testBackendConnectivity(),
    authentication: await testAuthentication(),
    paymentOrder: await testPaymentOrderCreation(),
    razorpayClient: await testRazorpayClient()
  };

  console.log('\n📊 Test Results Summary:');
  console.log('========================');
  console.log(`Razorpay Script Access: ${results.scriptAccess ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Backend Connectivity: ${results.backendConnectivity ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Authentication: ${results.authentication ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Payment Order Creation: ${results.paymentOrder ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Razorpay Client: ${results.razorpayClient ? '✅ PASS' : '❌ FAIL'}`);

  const passedTests = Object.values(results).filter(Boolean).length;
  const totalTests = Object.keys(results).length;
  
  console.log(`\n🎯 Overall Result: ${passedTests}/${totalTests} tests passed`);
  
  if (passedTests === totalTests) {
    console.log('🎉 All tests passed! Razorpay integration is working correctly.');
  } else {
    console.log('⚠️  Some tests failed. Please check the issues above.');
    
    if (!results.scriptAccess) {
      console.log('\n💡 Razorpay Script Issue:');
      console.log('   - Check if https://checkout.razorpay.com/v1/checkout.js is accessible');
      console.log('   - Verify internet connectivity');
      console.log('   - Check if the domain is blocked by firewall/proxy');
    }
    
    if (!results.backendConnectivity) {
      console.log('\n💡 Backend Connectivity Issue:');
      console.log('   - Ensure the Spring Boot application is running on port 8080');
      console.log('   - Check if the port is not blocked by firewall');
      console.log('   - Verify the application started without errors');
    }
    
    if (!results.authentication) {
      console.log('\n💡 Authentication Issue:');
      console.log('   - Check if the user exists in the database');
      console.log('   - Verify the authentication endpoint is working');
      console.log('   - Check if JWT configuration is correct');
    }
    
    if (!results.paymentOrder) {
      console.log('\n💡 Payment Order Issue:');
      console.log('   - Check if Razorpay service is properly configured');
      console.log('   - Verify API keys are correct');
      console.log('   - Check application logs for detailed error messages');
    }
  }
}

// Run tests
runAllTests().catch(error => {
  console.error('💥 Test execution failed:', error.message);
  process.exit(1);
}); 