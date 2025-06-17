# Database Setup Guide

## 🗄️ **Database Options Overview**

| Option | Cost | Setup Difficulty | Best For |
|--------|------|------------------|----------|
| **Local PostgreSQL** | Free | Easy | Development, small projects |
| **Supabase** | Free tier | Very Easy | Startups, MVPs |
| **Neon** | Free tier | Very Easy | Serverless, modern apps |
| **DigitalOcean** | $15/month | Easy | Production, reliable |
| **AWS RDS** | $13/month | Moderate | Enterprise, scalable |
| **Google Cloud SQL** | $7/month | Moderate | Google ecosystem |

## 🚀 **Quick Start - Choose Your Option**

### **Option 1: Local PostgreSQL (Free & Easy)**

**Best for:** Development, testing, small production apps

```bash
# 1. SSH into your VPS
ssh root@your-vps-ip

# 2. Install PostgreSQL
sudo apt update
sudo apt install postgresql postgresql-contrib -y
sudo systemctl start postgresql
sudo systemctl enable postgresql

# 3. Create database and user
sudo -u postgres psql
CREATE DATABASE delivery_app;
CREATE USER delivery_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE delivery_app TO delivery_user;
\q

# 4. Test connection
psql -h localhost -U delivery_user -d delivery_app
```

**Environment variables:**
```env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=delivery_user
DB_PASSWORD=your_secure_password
DB_NAME=delivery_app
NODE_ENV=production
```

### **Option 2: Supabase (Free Tier)**

**Best for:** Startups, MVPs, rapid development

1. **Go to [supabase.com](https://supabase.com)**
2. **Sign up and create new project**
3. **Get connection details:**
   - Go to Settings → Database
   - Copy connection string

**Environment variables:**
```env
DB_HOST=db.your-project.supabase.co
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_NAME=postgres
NODE_ENV=production
```

### **Option 3: DigitalOcean Managed Database ($15/month)**

**Best for:** Production apps, reliability

1. **Go to DigitalOcean dashboard**
2. **Create → Databases**
3. **Choose PostgreSQL**
4. **Select Basic plan ($15/month)**
5. **Choose region close to your VPS**
6. **Create cluster**

**Environment variables:**
```env
DB_HOST=your-cluster.ondigitalocean.com
DB_PORT=25060
DB_USERNAME=doadmin
DB_PASSWORD=your_password
DB_NAME=delivery_app
NODE_ENV=production
```

## 🔧 **Database Setup Steps**

### **Step 1: Create Database Tables**

Once you have your database connection, you need to create the tables. You have two options:

#### **Option A: Using SQL File (Recommended)**

```bash
# 1. Connect to your database
psql -h your_host -U your_username -d your_database

# 2. Run the initial schema
\i src/database/migrations/001-initial-schema.sql

# 3. Exit
\q
```

#### **Option B: Using TypeORM Migrations**

```bash
# 1. Install TypeORM CLI globally
npm install -g typeorm

# 2. Run migrations
npm run typeorm migration:run

# 3. Or run all migrations
npm run db:migrate
```

### **Step 2: Seed Initial Data (Optional)**

```bash
# Run database seeder
npm run db:seed
```

### **Step 3: Test Database Connection**

Create a test script to verify your connection:

```bash
# Create test file
nano test-db-connection.js
```

Add this content:
```javascript
const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function testConnection() {
  try {
    await client.connect();
    console.log('✅ Database connection successful!');
    
    const result = await client.query('SELECT NOW() as current_time');
    console.log('✅ Database query successful:', result.rows[0]);
    
    // Test if tables exist
    const tables = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    console.log('✅ Tables found:', tables.rows.map(row => row.table_name));
    
  } catch (err) {
    console.error('❌ Database connection failed:', err.message);
  } finally {
    await client.end();
  }
}

testConnection();
```

Run the test:
```bash
node test-db-connection.js
```

## 📊 **Database Service Comparison**

### **Free Options**

#### **1. Supabase**
- **Pros:** Free tier, real-time features, built-in auth
- **Cons:** Limited on free tier
- **Best for:** MVPs, startups

#### **2. Neon**
- **Pros:** Serverless, branching, modern
- **Cons:** Newer service
- **Best for:** Modern apps, serverless

#### **3. Local PostgreSQL**
- **Pros:** Free, full control, no limits
- **Cons:** Manual management, no backups
- **Best for:** Development, small projects

### **Paid Options**

#### **1. DigitalOcean Managed Database**
- **Cost:** $15-60/month
- **Pros:** Easy setup, good support, reliable
- **Cons:** Limited regions
- **Best for:** Production apps

#### **2. AWS RDS**
- **Cost:** $13-50/month
- **Pros:** Highly available, scalable, enterprise-grade
- **Cons:** Complex setup, expensive
- **Best for:** Enterprise, large scale

#### **3. Google Cloud SQL**
- **Cost:** $7-50/month
- **Pros:** Good integration, reliable
- **Cons:** Google ecosystem lock-in
- **Best for:** Google Cloud users

## 🛠️ **Step-by-Step Setup for Each Option**

### **Local PostgreSQL Setup**

```bash
# 1. Install PostgreSQL
sudo apt update
sudo apt install postgresql postgresql-contrib -y

# 2. Start PostgreSQL
sudo systemctl start postgresql
sudo systemctl enable postgresql

# 3. Create database and user
sudo -u postgres psql
CREATE DATABASE delivery_app;
CREATE USER delivery_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE delivery_app TO delivery_user;
\q

# 4. Create tables
psql -h localhost -U delivery_user -d delivery_app -f src/database/migrations/001-initial-schema.sql

# 5. Test connection
psql -h localhost -U delivery_user -d delivery_app
```

### **Supabase Setup**

1. **Go to [supabase.com](https://supabase.com)**
2. **Sign up with GitHub/Google**
3. **Create new project**
4. **Wait for setup to complete**
5. **Go to Settings → Database**
6. **Copy connection details**
7. **Use SQL Editor to run the schema**

### **DigitalOcean Setup**

1. **Go to DigitalOcean dashboard**
2. **Click "Create" → "Databases"**
3. **Choose PostgreSQL**
4. **Select plan:**
   - **Basic:** $15/month (1GB RAM, 1 vCPU)
   - **Standard:** $25/month (2GB RAM, 1 vCPU)
   - **Premium:** $60/month (4GB RAM, 2 vCPU)
5. **Choose region (close to your VPS)**
6. **Create cluster**
7. **Get connection details from cluster dashboard**

## 🔒 **Security Best Practices**

### **1. Strong Passwords**
```bash
# Generate strong password
openssl rand -base64 32
```

### **2. Database User Permissions**
```sql
-- Create user with limited permissions
CREATE USER app_user WITH PASSWORD 'strong_password';
GRANT CONNECT ON DATABASE delivery_app TO app_user;
GRANT USAGE ON SCHEMA public TO app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
```

### **3. Network Security**
```bash
# For local PostgreSQL, restrict connections
sudo nano /etc/postgresql/*/main/postgresql.conf
# Change: listen_addresses = 'localhost'

sudo nano /etc/postgresql/*/main/pg_hba.conf
# Add: host delivery_app delivery_user 127.0.0.1/32 md5
```

### **4. SSL Configuration**
```env
# For production databases
DB_SSL=true
DB_SSL_REJECT_UNAUTHORIZED=false
```

## 📈 **Performance Optimization**

### **1. Database Indexes**
```sql
-- Add performance indexes
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_deliveries_driver_id ON deliveries(driver_id);
CREATE INDEX idx_users_phone ON users(phone_number);
```

### **2. Connection Pooling**
```env
# Add to your .env file
DB_POOL_MIN=2
DB_POOL_MAX=10
DB_POOL_ACQUIRE_TIMEOUT=60000
```

### **3. Query Optimization**
```sql
-- Analyze table statistics
ANALYZE users;
ANALYZE orders;
ANALYZE deliveries;
```

## 🔄 **Backup Strategy**

### **Automated Backups**
```bash
# Create backup script
nano backup-db.sh
```

Add content:
```bash
#!/bin/bash
BACKUP_DIR="/backups/database"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="delivery_app"
DB_USER="your_username"
DB_HOST="your_host"

mkdir -p $BACKUP_DIR
pg_dump -h $DB_HOST -U $DB_USER $DB_NAME > $BACKUP_DIR/backup_$DATE.sql

# Keep only last 7 days
find $BACKUP_DIR -name "backup_*.sql" -mtime +7 -delete
```

Make executable:
```bash
chmod +x backup-db.sh
```

Add to crontab:
```bash
crontab -e
# Add: 0 2 * * * /path/to/backup-db.sh
```

## 🚨 **Troubleshooting**

### **Common Issues**

1. **Connection Refused**
   ```bash
   # Check if PostgreSQL is running
   sudo systemctl status postgresql
   
   # Check logs
   sudo tail -f /var/log/postgresql/postgresql-*.log
   ```

2. **Authentication Failed**
   ```bash
   # Check user permissions
   sudo -u postgres psql
   \du
   ```

3. **SSL Connection Issues**
   ```env
   # For cloud databases, try:
   DB_SSL=true
   DB_SSL_REJECT_UNAUTHORIZED=false
   ```

4. **Database Not Found**
   ```bash
   # List databases
   psql -h your_host -U your_username -l
   
   # Create database if missing
   createdb -h your_host -U your_username delivery_app
   ```

## 🎯 **Recommendation**

**For your delivery app, I recommend:**

1. **Development/Testing:** Local PostgreSQL (free)
2. **Production:** DigitalOcean Managed Database ($15/month)
3. **MVP/Startup:** Supabase (free tier)

**Quick decision guide:**
- **Budget < $20/month:** Local PostgreSQL or Supabase
- **Budget $20-50/month:** DigitalOcean Managed Database
- **Enterprise/Scale:** AWS RDS or Google Cloud SQL

## ✅ **Next Steps**

1. **Choose your database option**
2. **Follow the setup guide for your chosen option**
3. **Update your `.env` file with correct credentials**
4. **Test the database connection**
5. **Run the initial schema**
6. **Start your application**

Your database will be ready for your delivery app! 🚀 