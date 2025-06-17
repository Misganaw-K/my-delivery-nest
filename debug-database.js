const { Client } = require('pg');
require('dotenv').config();

console.log('🔍 Database Connection Debug Script');
console.log('=====================================\n');

// Display current environment variables
console.log('📋 Environment Variables:');
console.log(`DB_HOST: ${process.env.DB_HOST || 'NOT SET'}`);
console.log(`DB_PORT: ${process.env.DB_PORT || 'NOT SET'}`);
console.log(`DB_USERNAME: ${process.env.DB_USERNAME || 'NOT SET'}`);
console.log(`DB_PASSWORD: ${process.env.DB_PASSWORD ? '***SET***' : 'NOT SET'}`);
console.log(`DB_NAME: ${process.env.DB_NAME || 'NOT SET'}`);
console.log(`NODE_ENV: ${process.env.NODE_ENV || 'NOT SET'}`);
console.log('');

// Test 1: Basic connection test
async function testBasicConnection() {
  console.log('🧪 Test 1: Basic Connection Test');
  console.log('--------------------------------');
  
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 5432,
    user: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'delivery_app',
    ssl: false,
    connectionTimeoutMillis: 10000,
    query_timeout: 10000
  });

  try {
    console.log('⏳ Attempting to connect...');
    await client.connect();
    console.log('✅ Connection successful!');
    
    const result = await client.query('SELECT NOW() as current_time, version() as pg_version');
    console.log('✅ Query successful!');
    console.log(`   Current time: ${result.rows[0].current_time}`);
    console.log(`   PostgreSQL version: ${result.rows[0].pg_version.split(' ')[0]}`);
    
    return true;
  } catch (err) {
    console.log('❌ Connection failed!');
    console.log(`   Error: ${err.message}`);
    console.log(`   Code: ${err.code}`);
    console.log(`   Detail: ${err.detail || 'N/A'}`);
    console.log(`   Hint: ${err.hint || 'N/A'}`);
    return false;
  } finally {
    await client.end();
  }
}

// Test 2: Check if PostgreSQL is running
async function checkPostgreSQLStatus() {
  console.log('\n🧪 Test 2: PostgreSQL Service Status');
  console.log('------------------------------------');
  
  const { exec } = require('child_process');
  
  return new Promise((resolve) => {
    exec('sudo systemctl status postgresql', (error, stdout, stderr) => {
      if (error) {
        console.log('❌ PostgreSQL service check failed');
        console.log(`   Error: ${error.message}`);
        resolve(false);
        return;
      }
      
      console.log('📊 PostgreSQL Service Status:');
      console.log(stdout);
      resolve(true);
    });
  });
}

// Test 3: Check PostgreSQL logs
async function checkPostgreSQLLogs() {
  console.log('\n🧪 Test 3: PostgreSQL Logs (Last 10 lines)');
  console.log('-------------------------------------------');
  
  const { exec } = require('child_process');
  
  return new Promise((resolve) => {
    exec('sudo tail -n 10 /var/log/postgresql/postgresql-*.log', (error, stdout, stderr) => {
      if (error) {
        console.log('❌ Could not read PostgreSQL logs');
        console.log(`   Error: ${error.message}`);
        resolve(false);
        return;
      }
      
      if (stdout.trim()) {
        console.log('📋 Recent PostgreSQL Logs:');
        console.log(stdout);
      } else {
        console.log('ℹ️  No recent logs found');
      }
      resolve(true);
    });
  });
}

// Test 4: Check if port is listening
async function checkPortListening() {
  console.log('\n🧪 Test 4: Port Listening Check');
  console.log('-------------------------------');
  
  const { exec } = require('child_process');
  
  return new Promise((resolve) => {
    exec(`sudo netstat -tulpn | grep :${process.env.DB_PORT || 5432}`, (error, stdout, stderr) => {
      if (error) {
        console.log('❌ Port check failed');
        console.log(`   Error: ${error.message}`);
        resolve(false);
        return;
      }
      
      if (stdout.trim()) {
        console.log('✅ Port is listening:');
        console.log(stdout);
      } else {
        console.log('❌ Port is not listening');
      }
      resolve(true);
    });
  });
}

// Test 5: Test with different connection parameters
async function testAlternativeConnections() {
  console.log('\n🧪 Test 5: Alternative Connection Tests');
  console.log('---------------------------------------');
  
  const testConfigs = [
    {
      name: 'Test with 127.0.0.1',
      config: {
        host: '127.0.0.1',
        port: parseInt(process.env.DB_PORT) || 5432,
        user: process.env.DB_USERNAME || 'postgres',
        password: process.env.DB_PASSWORD || 'postgres',
        database: process.env.DB_NAME || 'delivery_app',
        ssl: false
      }
    },
    {
      name: 'Test with socket connection',
      config: {
        host: '/var/run/postgresql',
        port: parseInt(process.env.DB_PORT) || 5432,
        user: process.env.DB_USERNAME || 'postgres',
        password: process.env.DB_PASSWORD || 'postgres',
        database: process.env.DB_NAME || 'delivery_app',
        ssl: false
      }
    }
  ];

  for (const test of testConfigs) {
    console.log(`\n🔍 ${test.name}:`);
    const client = new Client(test.config);
    
    try {
      await client.connect();
      console.log('   ✅ Connection successful!');
      await client.end();
    } catch (err) {
      console.log(`   ❌ Connection failed: ${err.message}`);
    }
  }
}

// Test 6: Check database and user existence
async function checkDatabaseAndUser() {
  console.log('\n🧪 Test 6: Database and User Check');
  console.log('----------------------------------');
  
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 5432,
    user: 'postgres', // Connect as postgres superuser
    password: process.env.DB_PASSWORD || 'postgres',
    database: 'postgres', // Connect to default database
    ssl: false
  });

  try {
    await client.connect();
    console.log('✅ Connected as postgres superuser');
    
    // Check if database exists
    const dbResult = await client.query(`
      SELECT datname FROM pg_database WHERE datname = '${process.env.DB_NAME || 'delivery_app'}'
    `);
    
    if (dbResult.rows.length > 0) {
      console.log(`✅ Database '${process.env.DB_NAME || 'delivery_app'}' exists`);
    } else {
      console.log(`❌ Database '${process.env.DB_NAME || 'delivery_app'}' does not exist`);
    }
    
    // Check if user exists
    const userResult = await client.query(`
      SELECT usename FROM pg_user WHERE usename = '${process.env.DB_USERNAME || 'postgres'}'
    `);
    
    if (userResult.rows.length > 0) {
      console.log(`✅ User '${process.env.DB_USERNAME || 'postgres'}' exists`);
    } else {
      console.log(`❌ User '${process.env.DB_USERNAME || 'postgres'}' does not exist`);
    }
    
    // List all databases
    const allDbs = await client.query('SELECT datname FROM pg_database WHERE datistemplate = false');
    console.log('📋 Available databases:');
    allDbs.rows.forEach(row => console.log(`   - ${row.datname}`));
    
  } catch (err) {
    console.log(`❌ Superuser connection failed: ${err.message}`);
  } finally {
    await client.end();
  }
}

// Main execution
async function runAllTests() {
  console.log('🚀 Starting database diagnostics...\n');
  
  // Run all tests
  await testBasicConnection();
  await checkPostgreSQLStatus();
  await checkPostgreSQLLogs();
  await checkPortListening();
  await testAlternativeConnections();
  await checkDatabaseAndUser();
  
  console.log('\n🎯 Summary and Recommendations:');
  console.log('================================');
  console.log('1. Check if PostgreSQL is installed and running');
  console.log('2. Verify database and user exist');
  console.log('3. Check firewall settings');
  console.log('4. Verify connection parameters in .env file');
  console.log('5. Check PostgreSQL configuration files');
  console.log('\n📚 For more help, see DATABASE_SETUP.md');
}

// Run the diagnostics
runAllTests().catch(console.error); 