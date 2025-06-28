const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

async function checkAdminUser() {
  // Database connection (adjust these values based on your .env file)
  const pool = new Pool({
    host: 'localhost',
    port: 5432,
    database: 'delivery_app',
    user: 'postgres',
    password: 'postgres'
  });

  try {
    console.log('Checking admin user in database...');
    
    // Check if admin user exists
    const result = await pool.query(
      'SELECT id, email, password, role, "isActive", "isEmailVerified" FROM users WHERE email = $1',
      ['admin@shega.com']
    );

    if (result.rows.length === 0) {
      console.log('❌ Admin user not found in database!');
      return;
    }

    const adminUser = result.rows[0];
    console.log('✅ Admin user found:');
    console.log('ID:', adminUser.id);
    console.log('Email:', adminUser.email);
    console.log('Role:', adminUser.role);
    console.log('Is Active:', adminUser.isActive);
    console.log('Is Email Verified:', adminUser.isEmailVerified);
    console.log('Password hash:', adminUser.password.substring(0, 20) + '...');

    // Test password comparison
    const testPassword = 'Admin123';
    const isPasswordValid = await bcrypt.compare(testPassword, adminUser.password);
    console.log('Password "Admin123" is valid:', isPasswordValid);

    // Test with different password
    const wrongPassword = 'WrongPassword';
    const isWrongPasswordValid = await bcrypt.compare(wrongPassword, adminUser.password);
    console.log('Password "WrongPassword" is valid:', isWrongPasswordValid);

  } catch (error) {
    console.error('❌ Database error:', error.message);
  } finally {
    await pool.end();
  }
}

checkAdminUser(); 