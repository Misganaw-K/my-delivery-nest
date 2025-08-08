const { Client } = require('pg');

const client = new Client({
  host: 'localhost',
  port: 5434,
  user: 'postgres',
  password: 'password',
  database: 'delivery_app',
  connectionTimeoutMillis: 10000,
  query_timeout: 10000,
});

async function testConnection() {
  try {
    console.log('Attempting to connect to database...');
    await client.connect();
    console.log('Connected successfully!');
    
    const result = await client.query('SELECT 1 as test');
    console.log('Query result:', result.rows);
    
    await client.end();
    console.log('Connection closed.');
  } catch (error) {
    console.error('Connection error:', error);
  }
}

testConnection(); 
