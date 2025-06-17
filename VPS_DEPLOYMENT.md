# VPS Deployment Guide

## 🚀 Quick Start for VPS Deployment

### Prerequisites
- VPS server with Ubuntu/Debian
- PostgreSQL database (can be on same server or external)
- Node.js 18+ installed
- PM2 for process management (recommended)

### 1. Server Setup

#### Install Node.js and PM2
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 globally
sudo npm install -g pm2

# Verify installation
node --version
npm --version
pm2 --version
```

#### Install PostgreSQL (if using local database)
```bash
# Install PostgreSQL
sudo apt install postgresql postgresql-contrib -y

# Start and enable PostgreSQL
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database and user
sudo -u postgres psql
CREATE DATABASE delivery_app;
CREATE USER delivery_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE delivery_app TO delivery_user;
\q
```

### 2. Application Deployment

#### Clone and Setup Application
```bash
# Clone your repository
git clone <your-repo-url>
cd <your-project-directory>

# Install dependencies
npm install

# Build the application
npm run build
```

#### Environment Configuration
Create a production `.env` file:

```bash
# Copy the example file
cp .env.example .env.production

# Edit the production environment file
nano .env.production
```

**Update these critical variables for VPS deployment:**

```env
# Application Environment
NODE_ENV=production
PORT=3000

# Database Configuration (UPDATE THESE!)
DB_HOST=your_database_host_or_ip
DB_PORT=5432
DB_USERNAME=your_database_username
DB_PASSWORD=your_database_password
DB_NAME=delivery_app

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# CORS Origins (UPDATE FOR YOUR DOMAIN!)
CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com

# Other configurations...
```

### 3. Database Connection Issues - SOLUTIONS

#### Issue: AggregateError with internalConnectMultiple

**Root Cause:** The application is trying to connect to `localhost:5432` but your database is on a different host.

**Solutions:**

1. **If database is on the same VPS:**
   ```env
   DB_HOST=localhost
   DB_PORT=5432
   DB_USERNAME=delivery_user
   DB_PASSWORD=your_secure_password
   DB_NAME=delivery_app
   ```

2. **If database is on a different server:**
   ```env
   DB_HOST=your_database_server_ip
   DB_PORT=5432
   DB_USERNAME=your_database_username
   DB_PASSWORD=your_database_password
   DB_NAME=delivery_app
   ```

3. **If using external database service (AWS RDS, DigitalOcean, etc.):**
   ```env
   DB_HOST=your-db-instance.region.rds.amazonaws.com
   DB_PORT=5432
   DB_USERNAME=your_username
   DB_PASSWORD=your_password
   DB_NAME=delivery_app
   ```

#### Test Database Connection
```bash
# Test connection before starting the app
node -e "
const { Client } = require('pg');
const client = new Client({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'delivery_app',
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

client.connect()
  .then(() => {
    console.log('✅ Database connection successful!');
    return client.query('SELECT NOW()');
  })
  .then(result => {
    console.log('✅ Database query successful:', result.rows[0]);
    client.end();
  })
  .catch(err => {
    console.error('❌ Database connection failed:', err.message);
    process.exit(1);
  });
"
```

### 4. Start Application with PM2

#### Create PM2 Ecosystem File
Create `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [{
    name: 'delivery-api',
    script: 'dist/main.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'development'
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    env_file: '.env.production',
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
    max_memory_restart: '1G',
    restart_delay: 4000,
    max_restarts: 10,
    min_uptime: '10s'
  }]
};
```

#### Start Application
```bash
# Create logs directory
mkdir -p logs

# Start with PM2
pm2 start ecosystem.config.js --env production

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup
```

### 5. Nginx Configuration (Optional but Recommended)

#### Install Nginx
```bash
sudo apt install nginx -y
```

#### Create Nginx Configuration
```bash
sudo nano /etc/nginx/sites-available/delivery-api
```

Add this configuration:
```nginx
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

#### Enable Site
```bash
sudo ln -s /etc/nginx/sites-available/delivery-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 6. SSL Certificate (Recommended)

#### Install Certbot
```bash
sudo apt install certbot python3-certbot-nginx -y
```

#### Get SSL Certificate
```bash
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

### 7. Firewall Configuration

```bash
# Allow SSH, HTTP, HTTPS
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
```

### 8. Monitoring and Maintenance

#### PM2 Commands
```bash
# View logs
pm2 logs delivery-api

# Monitor processes
pm2 monit

# Restart application
pm2 restart delivery-api

# Stop application
pm2 stop delivery-api

# Delete application from PM2
pm2 delete delivery-api
```

#### Health Checks
```bash
# Check application health
curl http://localhost:3000/health

# Check database connectivity
curl http://localhost:3000/health/database
```

### 9. Troubleshooting

#### Common Issues and Solutions

1. **Database Connection Failed**
   ```bash
   # Check if PostgreSQL is running
   sudo systemctl status postgresql
   
   # Check PostgreSQL logs
   sudo tail -f /var/log/postgresql/postgresql-*.log
   
   # Test connection manually
   psql -h your_host -U your_username -d your_database
   ```

2. **Application Won't Start**
   ```bash
   # Check PM2 logs
   pm2 logs delivery-api
   
   # Check application logs
   tail -f logs/err.log
   tail -f logs/out.log
   ```

3. **Port Already in Use**
   ```bash
   # Check what's using port 3000
   sudo netstat -tulpn | grep :3000
   
   # Kill process if needed
   sudo kill -9 <PID>
   ```

4. **Permission Issues**
   ```bash
   # Fix file permissions
   sudo chown -R $USER:$USER /path/to/your/app
   chmod +x /path/to/your/app/dist/main.js
   ```

### 10. Backup Strategy

#### Database Backup
```bash
# Create backup script
nano backup-db.sh
```

Add this content:
```bash
#!/bin/bash
BACKUP_DIR="/backups/database"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="delivery_app"
DB_USER="your_username"

mkdir -p $BACKUP_DIR
pg_dump -h localhost -U $DB_USER $DB_NAME > $BACKUP_DIR/backup_$DATE.sql

# Keep only last 7 days of backups
find $BACKUP_DIR -name "backup_*.sql" -mtime +7 -delete
```

Make it executable:
```bash
chmod +x backup-db.sh
```

Add to crontab for daily backups:
```bash
crontab -e
# Add this line:
0 2 * * * /path/to/your/app/backup-db.sh
```

### 11. Performance Optimization

#### Database Optimization
```sql
-- Add indexes for better performance
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_deliveries_driver_id ON deliveries(driver_id);
```

#### Application Optimization
```bash
# Enable compression in nginx
sudo nano /etc/nginx/nginx.conf
# Add: gzip on; in http block

# Restart nginx
sudo systemctl restart nginx
```

### 12. Security Checklist

- [ ] Change default PostgreSQL password
- [ ] Use strong JWT secret
- [ ] Enable SSL/TLS
- [ ] Configure firewall
- [ ] Regular security updates
- [ ] Database backups
- [ ] Monitor logs for suspicious activity

### 13. Update Process

```bash
# Pull latest changes
git pull origin main

# Install dependencies
npm install

# Build application
npm run build

# Restart with PM2
pm2 restart delivery-api

# Check status
pm2 status
```

## 🎉 Success!

Your delivery API should now be running successfully on your VPS server. The database connection issues should be resolved by properly configuring the environment variables to point to your actual database server.

**Key Points:**
1. ✅ Fixed TypeScript error (removed invalid `retryAttempts`)
2. ✅ Updated database config to use environment variables
3. ✅ Provided comprehensive VPS deployment guide
4. ✅ Included database connection troubleshooting

**Next Steps:**
1. Follow the VPS deployment guide
2. Update your `.env` file with correct database credentials
3. Test the database connection before starting the application
4. Use PM2 for process management
5. Set up monitoring and backups 