const axios = require('axios');

async function testAdminLogin() {
  try {
    console.log('Testing admin login...');
    
    const loginData = {
      email: 'admin@shega.com',
      password: 'Admin123'
    };

    console.log('Login data:', loginData);

    const response = await axios.post('http://localhost:3000/api/v1/auth/admin/login', loginData, {
      headers: {
        'Content-Type': 'application/json'
      }
    });

    console.log('✅ Login successful!');
    console.log('Response:', response.data);
    
  } catch (error) {
    console.log('❌ Login failed!');
    console.log('Error status:', error.response?.status);
    console.log('Error message:', error.response?.data);
    console.log('Full error:', error.message);
  }
}

testAdminLogin(); 