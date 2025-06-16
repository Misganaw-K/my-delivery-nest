const { DataSource } = require('typeorm');

const AppDataSource = new DataSource({
  type: "postgres",
  host: "127.0.0.1",
  port: 5432,
  username: "postgres",
  password: "postgres",
  database: "delivery_app",
  synchronize: false,
  logging: true,
  ssl: false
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