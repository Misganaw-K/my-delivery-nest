#!/bin/bash

echo "🔧 PostgreSQL Connection Fix Script for Ubuntu 20.04"
echo "=================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if running as root
if [[ $EUID -eq 0 ]]; then
   print_error "This script should not be run as root"
   exit 1
fi

print_status "Starting PostgreSQL connection diagnostics..."

# 1. Check if PostgreSQL is running
print_status "1. Checking PostgreSQL service status..."
if systemctl is-active --quiet postgresql; then
    print_status "PostgreSQL is running"
else
    print_error "PostgreSQL is not running. Starting it..."
    sudo systemctl start postgresql
    sudo systemctl enable postgresql
fi

# 2. Check PostgreSQL version
print_status "2. Checking PostgreSQL version..."
psql_version=$(psql --version 2>/dev/null | head -n1)
if [ $? -eq 0 ]; then
    print_status "PostgreSQL version: $psql_version"
else
    print_error "PostgreSQL client not found. Installing..."
    sudo apt update
    sudo apt install -y postgresql-client
fi

# 3. Check if postgres user exists and can connect
print_status "3. Testing postgres user connection..."
if sudo -u postgres psql -c "SELECT version();" >/dev/null 2>&1; then
    print_status "Postgres user can connect successfully"
else
    print_error "Postgres user cannot connect"
fi

# 4. Check PostgreSQL configuration files
print_status "4. Checking PostgreSQL configuration..."

# Check postgresql.conf
PG_CONF="/etc/postgresql/*/main/postgresql.conf"
if [ -f $PG_CONF ]; then
    print_status "PostgreSQL config found: $PG_CONF"
    
    # Check listen_addresses
    LISTEN_ADDR=$(sudo grep "listen_addresses" $PG_CONF | head -1)
    print_status "Listen addresses: $LISTEN_ADDR"
    
    # Check port
    PORT=$(sudo grep "port" $PG_CONF | head -1)
    print_status "Port: $PORT"
else
    print_error "PostgreSQL config not found"
fi

# Check pg_hba.conf
PG_HBA="/etc/postgresql/*/main/pg_hba.conf"
if [ -f $PG_HBA ]; then
    print_status "pg_hba.conf found: $PG_HBA"
    
    # Show current authentication methods
    print_status "Current authentication methods:"
    sudo grep -E "^(local|host)" $PG_HBA | head -5
else
    print_error "pg_hba.conf not found"
fi

# 5. Test connection with different methods
print_status "5. Testing database connections..."

# Test with psql
print_status "Testing with psql..."
if PGPASSWORD=postgres psql -h localhost -U postgres -d delivery_app -c "SELECT 1;" >/dev/null 2>&1; then
    print_status "✅ Connection successful with psql"
else
    print_error "❌ Connection failed with psql"
fi

# Test with 127.0.0.1
print_status "Testing with 127.0.0.1..."
if PGPASSWORD=postgres psql -h 127.0.0.1 -U postgres -d delivery_app -c "SELECT 1;" >/dev/null 2>&1; then
    print_status "✅ Connection successful with 127.0.0.1"
else
    print_error "❌ Connection failed with 127.0.0.1"
fi

# 6. Check if database exists
print_status "6. Checking if delivery_app database exists..."
if sudo -u postgres psql -lqt | cut -d \| -f 1 | grep -qw delivery_app; then
    print_status "✅ Database 'delivery_app' exists"
else
    print_warning "Database 'delivery_app' does not exist. Creating it..."
    sudo -u postgres createdb delivery_app
fi

# 7. Check firewall status
print_status "7. Checking firewall status..."
if command -v ufw >/dev/null 2>&1; then
    UFW_STATUS=$(sudo ufw status)
    print_status "UFW Status: $UFW_STATUS"
    
    if echo "$UFW_STATUS" | grep -q "Status: active"; then
        print_warning "Firewall is active. Checking if port 5432 is allowed..."
        if sudo ufw status | grep -q "5432"; then
            print_status "✅ Port 5432 is allowed in firewall"
        else
            print_warning "Port 5432 might be blocked by firewall"
        fi
    fi
else
    print_status "UFW not installed"
fi

# 8. Check if port 5432 is listening
print_status "8. Checking if port 5432 is listening..."
if netstat -tlnp 2>/dev/null | grep -q ":5432"; then
    print_status "✅ Port 5432 is listening"
    netstat -tlnp 2>/dev/null | grep ":5432"
else
    print_error "❌ Port 5432 is not listening"
fi

# 9. Test Node.js connection
print_status "9. Testing Node.js connection..."
if [ -f "test-db.js" ]; then
    print_status "Running Node.js connection test..."
    node test-db.js
else
    print_warning "test-db.js not found"
fi

# 10. Provide recommendations
echo ""
print_status "10. Recommendations:"
echo "========================"

# Check current configuration
if grep -q "127.0.0.1" src/config/database.config.ts; then
    print_warning "Your config still uses 127.0.0.1. Consider using 'localhost'"
fi

print_status "If connection still fails, try these steps:"
echo "1. Restart PostgreSQL: sudo systemctl restart postgresql"
echo "2. Check logs: sudo tail -f /var/log/postgresql/postgresql-*.log"
echo "3. Verify postgres user password: sudo -u postgres psql -c '\password'"
echo "4. Check if PostgreSQL is configured to accept local connections"
echo "5. Try connecting with: PGPASSWORD=postgres psql -h localhost -U postgres -d delivery_app"

print_status "Script completed!" 