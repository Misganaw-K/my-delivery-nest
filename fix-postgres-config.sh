#!/bin/bash

echo "🔧 PostgreSQL Configuration Fix Script"
echo "====================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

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
if [[ $EUID -ne 0 ]]; then
   print_error "This script must be run as root (use sudo)"
   exit 1
fi

print_status "Starting PostgreSQL configuration fix..."

# Find PostgreSQL version and config directory
PG_VERSION=$(psql --version | grep -oP '\d+\.\d+' | head -1)
PG_CONF_DIR="/etc/postgresql/$PG_VERSION/main"

if [ ! -d "$PG_CONF_DIR" ]; then
    print_error "PostgreSQL config directory not found: $PG_CONF_DIR"
    exit 1
fi

print_status "PostgreSQL version: $PG_VERSION"
print_status "Config directory: $PG_CONF_DIR"

# Backup original files
print_status "Creating backups of original configuration files..."

if [ -f "$PG_CONF_DIR/postgresql.conf" ]; then
    cp "$PG_CONF_DIR/postgresql.conf" "$PG_CONF_DIR/postgresql.conf.backup.$(date +%Y%m%d_%H%M%S)"
    print_status "Backed up postgresql.conf"
fi

if [ -f "$PG_CONF_DIR/pg_hba.conf" ]; then
    cp "$PG_CONF_DIR/pg_hba.conf" "$PG_CONF_DIR/pg_hba.conf.backup.$(date +%Y%m%d_%H%M%S)"
    print_status "Backed up pg_hba.conf"
fi

# Fix postgresql.conf
print_status "Configuring postgresql.conf..."

# Set listen_addresses to accept local connections
sed -i "s/#listen_addresses = 'localhost'/listen_addresses = 'localhost'/" "$PG_CONF_DIR/postgresql.conf"
sed -i "s/listen_addresses = 'localhost'/listen_addresses = 'localhost'/" "$PG_CONF_DIR/postgresql.conf"

# Ensure port is set correctly
sed -i "s/#port = 5432/port = 5432/" "$PG_CONF_DIR/postgresql.conf"

# Enable logging for debugging
sed -i "s/#logging_collector = off/logging_collector = on/" "$PG_CONF_DIR/postgresql.conf"
sed -i "s/#log_directory = 'log'/log_directory = 'pg_log'/" "$PG_CONF_DIR/postgresql.conf"
sed -i "s/#log_filename = 'postgresql-%Y-%m-%d_%H%M%S.log'/log_filename = 'postgresql-%Y-%m-%d_%H%M%S.log'/" "$PG_CONF_DIR/postgresql.conf"

print_status "postgresql.conf configured"

# Fix pg_hba.conf
print_status "Configuring pg_hba.conf..."

# Create a new pg_hba.conf with proper local authentication
cat > "$PG_CONF_DIR/pg_hba.conf" << 'EOF'
# PostgreSQL Client Authentication Configuration File
# ===================================================
#
# Refer to the "Client Authentication" section in the PostgreSQL
# documentation for a complete description of this file.

# TYPE  DATABASE        USER            ADDRESS                 METHOD

# "local" is for Unix domain socket connections only
local   all             all                                     peer

# IPv4 local connections:
host    all             all             127.0.0.1/32            md5
host    all             all             ::1/128                 md5

# IPv6 local connections:
host    all             all             ::1/128                 md5

# Allow replication connections from localhost, by a user with the
# replication privilege.
local   replication     all                                     peer
host    replication     all             127.0.0.1/32            md5
host    replication     all             ::1/128                 md5
EOF

print_status "pg_hba.conf configured"

# Set proper permissions
chown postgres:postgres "$PG_CONF_DIR/postgresql.conf"
chown postgres:postgres "$PG_CONF_DIR/pg_hba.conf"
chmod 644 "$PG_CONF_DIR/postgresql.conf"
chmod 600 "$PG_CONF_DIR/pg_hba.conf"

print_status "File permissions set correctly"

# Restart PostgreSQL
print_status "Restarting PostgreSQL service..."
systemctl restart postgresql

if systemctl is-active --quiet postgresql; then
    print_status "✅ PostgreSQL restarted successfully"
else
    print_error "❌ PostgreSQL failed to restart"
    print_status "Checking logs..."
    journalctl -u postgresql --no-pager -n 20
    exit 1
fi

# Test connection
print_status "Testing connection..."
sleep 2

if sudo -u postgres psql -c "SELECT version();" >/dev/null 2>&1; then
    print_status "✅ PostgreSQL is working correctly"
else
    print_error "❌ PostgreSQL connection test failed"
fi

# Create database if it doesn't exist
print_status "Checking if delivery_app database exists..."
if ! sudo -u postgres psql -lqt | cut -d \| -f 1 | grep -qw delivery_app; then
    print_status "Creating delivery_app database..."
    sudo -u postgres createdb delivery_app
    print_status "✅ Database created"
else
    print_status "✅ Database already exists"
fi

# Set postgres user password
print_status "Setting postgres user password..."
sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'postgres';" >/dev/null 2>&1
print_status "✅ Password set"

print_status "Configuration complete!"
print_status "You can now test your NestJS application connection." 