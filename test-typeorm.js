const { DataSource } = require('typeorm');

const AppDataSource = new DataSource({
  type: "postgres",
  host: "localhost",
  port: 5432,
  username: "postgres",
  password: "postgres",
  database: "delivery_app",
  synchronize: false,
  logging: true,
  ssl: false,
  extra: {
    connectionLimit: 10,
    acquireTimeout: 60000,
    timeout: 60000,
  },
  retryAttempts: 3,
  retryDelay: 3000,
});

async function testTypeORM() {
  try {
    console.log('Attempting to connect with TypeORM...');
    await AppDataSource.initialize();
    console.log('TypeORM connected successfully!');
    
    const result = await AppDataSource.query('SELECT 1 as test');
    console.log('Query result:', result);
    
    await AppDataSource.destroy();
    console.log('TypeORM connection closed.');
  } catch (error) {
    console.error('TypeORM connection error:', error);
  }
}

testTypeORM(); 