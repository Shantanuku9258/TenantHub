const API_BASE_URL = "http://localhost:8080/api";

// Test authentication and bill creation
async function testAuthenticationAndBillCreation() {
  try {
    console.log('=== Testing Authentication and Bill Creation ===\n');
    
    // Step 1: Test login
    console.log('1. Testing login...');
    const loginResponse = await fetch(`${API_BASE_URL}/v1/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: "admin@example.com",
        password: "password"
      })
    });

    console.log('Login response status:', loginResponse.status);
    
    if (!loginResponse.ok) {
      const errorText = await loginResponse.text();
      console.log('Login failed:', errorText);
      return;
    }

    const loginData = await loginResponse.json();
    console.log('Login successful! Token received.');
    console.log('User:', loginData.email, 'Role:', loginData.role);
    
    const token = loginData.accessToken;
    
    // Step 2: Test bill creation with authentication
    console.log('\n2. Testing shared bill creation...');
    const billData = {
      utilityName: "Electricity",
      amount: 1500.0,
      dueDate: "2024-02-15",
      billType: "SHARED",
      description: "Monthly electricity bill",
      sharedTenantEmails: ["tenant1@example.com", "tenant2@example.com"]
    };

    const billResponse = await fetch(`${API_BASE_URL}/bills/shared`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(billData)
    });

    console.log('Bill creation response status:', billResponse.status);
    
    if (billResponse.ok) {
      const billResult = await billResponse.json();
      console.log('✅ Bill created successfully!');
      console.log('Bill ID:', billResult.id);
      console.log('Bill Number:', billResult.billNumber);
      console.log('Utility:', billResult.utilityName);
      console.log('Amount:', billResult.amount);
    } else {
      const errorText = await billResponse.text();
      console.log('❌ Bill creation failed:', errorText);
    }

    // Step 3: Test getting bills
    console.log('\n3. Testing get my bills...');
    const billsResponse = await fetch(`${API_BASE_URL}/bills/my-bills`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      }
    });

    console.log('Get bills response status:', billsResponse.status);
    
    if (billsResponse.ok) {
      const bills = await billsResponse.json();
      console.log('✅ Retrieved bills successfully!');
      console.log('Number of bills:', bills.length);
      if (bills.length > 0) {
        console.log('Latest bill:', bills[0].utilityName, '-', bills[0].amount);
      }
    } else {
      const errorText = await billsResponse.text();
      console.log('❌ Get bills failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
}

// Run the test
testAuthenticationAndBillCreation(); 