const { Pool } = require('pg');

async function checkTables() {
  const pool = new Pool({
    host: 'localhost',
    port: 5432,
    database: 'delivery_app',
    user: 'postgres',
    password: 'postgres'
  });

  try {
    console.log('Checking tables in database...');
    
    // List all tables
    const result = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);

    console.log('Tables found:');
    if (result.rows.length === 0) {
      console.log('❌ No tables found in database!');
    } else {
      result.rows.forEach(row => {
        console.log('-', row.table_name);
      });
    }

  } catch (error) {
    console.error('❌ Database error:', error.message);
  } finally {
    await pool.end();
  }
}

checkTables(); 