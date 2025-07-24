const https = require('https');
const http = require('http');

// Simple test function
async function testLogin() {
  console.log('Testing login...');
  
  const postData = JSON.stringify({
    email: 'owner1@example.com',
    password: 'password123'
  });

  const options = {
    hostname: 'localhost',
    port: 8080,
    path: '/api/v1/auth/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      console.log('Status:', res.statusCode);
      console.log('Headers:', res.headers);

      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        console.log('Response:', data);
        resolve({ status: res.statusCode, data: data });
      });
    });

    req.on('error', (err) => {
      console.error('Error:', err.message);
      reject(err);
    });

    req.write(postData);
    req.end();
  });
}

// Run the test
setTimeout(() => {
  testLogin().then(result => {
    if (result.status === 200) {
      console.log('✅ Login successful!');
      const response = JSON.parse(result.data);
      console.log('Token received:', response.accessToken ? 'Yes' : 'No');
    } else {
      console.log('❌ Login failed with status:', result.status);
    }
  }).catch(err => {
    console.log('❌ Test failed:', err.message);
  });
}, 5000); 