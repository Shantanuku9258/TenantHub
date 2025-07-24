const API_BASE_URL = "http://localhost:8080/api";

// Test data
const testBillData = {
  utilityName: "Electricity",
  amount: 1500.0,
  dueDate: "2024-02-15",
  billType: "SHARED",
  description: "Monthly electricity bill",
  sharedTenantEmails: ["tenant1@example.com", "tenant2@example.com"]
};

// Test shared bill creation
async function testSharedBillCreation() {
  try {
    console.log('Testing shared bill creation...');
    console.log('Request data:', JSON.stringify(testBillData, null, 2));
    
    const response = await fetch(`${API_BASE_URL}/bills/shared`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer YOUR_TOKEN_HERE" // Replace with actual token
      },
      body: JSON.stringify(testBillData)
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', Object.fromEntries(response.headers.entries()));
    
    if (response.ok) {
      const result = await response.json();
      console.log('Success! Response:', JSON.stringify(result, null, 2));
    } else {
      const errorText = await response.text();
      console.log('Error response:', errorText);
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
}

// Test owner bill creation
async function testOwnerBillCreation() {
  try {
    console.log('\nTesting owner bill creation...');
    console.log('Request data:', JSON.stringify(testBillData, null, 2));
    
    const response = await fetch(`${API_BASE_URL}/bills/owner`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer YOUR_TOKEN_HERE" // Replace with actual token
      },
      body: JSON.stringify(testBillData)
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', Object.fromEntries(response.headers.entries()));
    
    if (response.ok) {
      const result = await response.json();
      console.log('Success! Response:', JSON.stringify(result, null, 2));
    } else {
      const errorText = await response.text();
      console.log('Error response:', errorText);
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
}

// Run tests
console.log('Starting bill creation tests...\n');
testSharedBillCreation();
setTimeout(() => testOwnerBillCreation(), 2000); 