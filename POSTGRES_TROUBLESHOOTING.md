# PostgreSQL Connection Troubleshooting Guide for Ubuntu 20.04

## Problem Description
You're experiencing database connectivity issues with your NestJS application on Ubuntu 20.04 VPS. The error shows:
```
AggregateError: 
    at internalConnectMultiple (node:net:1122:18)
    at afterConnectMultiple (node:net:1689:7)
```

## Root Causes & Solutions

### 1. Host Configuration Issue
**Problem**: Using `127.0.0.1` instead of `localhost`
**Solution**: ✅ **FIXED** - Updated configuration files to use `localhost`

### 2. PostgreSQL Configuration Issues
**Problem**: PostgreSQL not configured to accept local connections
**Solution**: Run the configuration fix script

### 3. Firewall/Network Issues
**Problem**: Ubuntu firewall blocking port 5432
**Solution**: Check and configure firewall rules

### 4. Database User/Password Issues
**Problem**: Incorrect postgres user password or permissions
**Solution**: Reset postgres user password

## Step-by-Step Solution

### Step 1: Run Diagnostic Script
```bash
# Make script executable and run
chmod +x fix-postgres-connection.sh
./fix-postgres-connection.sh
```

This script will:
- Check PostgreSQL service status
- Verify PostgreSQL version
- Test postgres user connection
- Check configuration files
- Test database connections
- Check firewall status
- Verify port listening
- Test Node.js connection

### Step 2: Fix PostgreSQL Configuration
```bash
# Run as root (use sudo)
sudo chmod +x fix-postgres-config.sh
sudo ./fix-postgres-config.sh
```

This script will:
- Backup original configuration files
- Configure `postgresql.conf` for local connections
- Set up proper `pg_hba.conf` authentication
- Restart PostgreSQL service
- Create database if missing
- Set postgres user password

### Step 3: Manual Verification

#### Check PostgreSQL Service
```bash
sudo systemctl status postgresql
sudo systemctl start postgresql  # if not running
sudo systemctl enable postgresql  # enable on boot
```

#### Test Direct Connection
```bash
# Test with psql
PGPASSWORD=postgres psql -h localhost -U postgres -d delivery_app -c "SELECT 1;"

# Test with 127.0.0.1
PGPASSWORD=postgres psql -h 127.0.0.1 -U postgres -d delivery_app -c "SELECT 1;"
```

#### Check PostgreSQL Logs
```bash
sudo tail -f /var/log/postgresql/postgresql-*.log
```

#### Verify Configuration Files
```bash
# Check postgresql.conf
sudo grep "listen_addresses" /etc/postgresql/*/main/postgresql.conf
sudo grep "port" /etc/postgresql/*/main/postgresql.conf

# Check pg_hba.conf
sudo grep -E "^(local|host)" /etc/postgresql/*/main/pg_hba.conf
```

### Step 4: Test NestJS Application

#### Test Database Connection
```bash
# Test with Node.js
node test-db.js

# Test with TypeORM
node test-typeorm.js
```

#### Start NestJS Application
```bash
# Development mode
npm run start:dev

# Production mode
npm run start:prod
```

## Common Issues & Solutions

### Issue 1: "Connection refused"
**Cause**: PostgreSQL not running or wrong port
**Solution**:
```bash
sudo systemctl restart postgresql
sudo netstat -tlnp | grep 5432
```

### Issue 2: "Authentication failed"
**Cause**: Wrong password or authentication method
**Solution**:
```bash
sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'postgres';"
```

### Issue 3: "Database does not exist"
**Cause**: Database not created
**Solution**:
```bash
sudo -u postgres createdb delivery_app
```

### Issue 4: "Permission denied"
**Cause**: File permission issues
**Solution**:
```bash
sudo chown postgres:postgres /etc/postgresql/*/main/postgresql.conf
sudo chown postgres:postgres /etc/postgresql/*/main/pg_hba.conf
sudo chmod 644 /etc/postgresql/*/main/postgresql.conf
sudo chmod 600 /etc/postgresql/*/main/pg_hba.conf
```

### Issue 5: Firewall blocking connection
**Cause**: UFW blocking port 5432
**Solution**:
```bash
sudo ufw allow 5432
sudo ufw status
```

## Configuration Changes Made

### 1. Database Configuration Files Updated
- `src/config/database.config.ts`: Changed host from `127.0.0.1` to `localhost`
- `src/app.module.ts`: Updated DataSource configuration
- `test-db.js`: Updated connection settings
- `test-typeorm.js`: Updated TypeORM configuration

### 2. Added Connection Pool Settings
```typescript
extra: {
  connectionLimit: 10,
  acquireTimeout: 60000,
  timeout: 60000,
},
retryAttempts: 3,
retryDelay: 3000,
```

### 3. PostgreSQL Configuration
- `listen_addresses = 'localhost'`
- `port = 5432`
- Proper authentication in `pg_hba.conf`
- Enabled logging for debugging

## Verification Checklist

- [ ] PostgreSQL service is running
- [ ] Port 5432 is listening
- [ ] Database 'delivery_app' exists
- [ ] Postgres user can connect
- [ ] Authentication works with password
- [ ] Node.js can connect to database
- [ ] NestJS application starts without errors
- [ ] Database queries work in application

## Additional Debugging

### Check Network Connectivity
```bash
# Test if port is reachable
telnet localhost 5432
nc -zv localhost 5432
```

### Check Process Status
```bash
# Check PostgreSQL processes
ps aux | grep postgres

# Check listening ports
sudo netstat -tlnp | grep postgres
```

### Monitor Real-time Logs
```bash
# PostgreSQL logs
sudo tail -f /var/log/postgresql/postgresql-*.log

# System logs
sudo journalctl -u postgresql -f
```

## Environment Variables (Optional)

If you want to use environment variables, create a `.env` file:
```env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_NAME=delivery_app
```

## Final Notes

1. **Always backup** configuration files before making changes
2. **Restart PostgreSQL** after configuration changes
3. **Check logs** for detailed error messages
4. **Test connections** at each step
5. **Use localhost** instead of 127.0.0.1 for better compatibility

If you still experience issues after following this guide, please check:
- PostgreSQL version compatibility
- System resources (memory, disk space)
- Network configuration
- SELinux settings (if enabled) 