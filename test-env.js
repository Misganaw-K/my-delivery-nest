require('dotenv').config();

console.log('🔍 Environment Variables Test');
console.log('==============================\n');

console.log('📋 Database Configuration:');
console.log(`DB_HOST: ${process.env.DB_HOST || 'NOT SET'}`);
console.log(`DB_PORT: ${process.env.DB_PORT || 'NOT SET'}`);
console.log(`DB_USERNAME: ${process.env.DB_USERNAME || 'NOT SET'}`);
console.log(`DB_PASSWORD: ${process.env.DB_PASSWORD ? '***SET***' : 'NOT SET'}`);
console.log(`DB_NAME: ${process.env.DB_NAME || 'NOT SET'}`);
console.log(`NODE_ENV: ${process.env.NODE_ENV || 'NOT SET'}`);

console.log('\n🔍 Environment File Check:');
const fs = require('fs');
const path = require('path');

const envFiles = ['.env', '.env.local', '.env.production'];
envFiles.forEach(file => {
  const filePath = path.join(process.cwd(), file);
  if (fs.existsSync(filePath)) {
    console.log(`✅ ${file} exists`);
    const stats = fs.statSync(filePath);
    console.log(`   Size: ${stats.size} bytes`);
    console.log(`   Modified: ${stats.mtime}`);
  } else {
    console.log(`❌ ${file} does not exist`);
  }
});

console.log('\n🎯 Current Working Directory:');
console.log(process.cwd());

console.log('\n📁 Files in current directory:');
fs.readdirSync(process.cwd()).forEach(file => {
  if (file.startsWith('.env')) {
    console.log(`   - ${file}`);
  }
}); 