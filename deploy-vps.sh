#!/bin/bash

# VPS Deployment Script for Delivery App
# This script will help fix database connection issues

set -e

echo "🚀 VPS Deployment Script for Delivery App"
echo "=========================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check if running as root
if [ "$EUID" -eq 0 ]; then
    print_warning "Running as root. Consider running as a regular user with sudo privileges."
fi

# Step 1: Check current directory
echo ""
print_status "Step 1: Checking current directory"
echo "Current directory: $(pwd)"
echo "Files in current directory:"
ls -la | head -10

# Step 2: Check environment files
echo ""
print_status "Step 2: Checking environment files"
if [ -f ".env" ]; then
    print_status ".env file exists"
    echo "Environment variables in .env:"
    grep -E "DB_|NODE_ENV" .env || echo "No DB_ or NODE_ENV variables found"
else
    print_error ".env file not found"
fi

if [ -f ".env.production" ]; then
    print_status ".env.production file exists"
else
    print_warning ".env.production file not found"
fi

# Step 3: Check PostgreSQL status
echo ""
print_status "Step 3: Checking PostgreSQL status"
if systemctl is-active --quiet postgresql; then
    print_status "PostgreSQL is running"
    systemctl status postgresql --no-pager -l
else
    print_error "PostgreSQL is not running"
    echo "Starting PostgreSQL..."
    sudo systemctl start postgresql
    sudo systemctl enable postgresql
fi

# Step 4: Test database connection
echo ""
print_status "Step 4: Testing database connection"
if command -v psql &> /dev/null; then
    print_status "PostgreSQL client is installed"
    
    # Test connection with current environment
    if [ -f ".env" ]; then
        source .env
        echo "Testing connection with:"
        echo "  Host: ${DB_HOST:-localhost}"
        echo "  Port: ${DB_PORT:-5432}"
        echo "  User: ${DB_USERNAME:-postgres}"
        echo "  Database: ${DB_NAME:-delivery_app}"
        
        if PGPASSWORD="${DB_PASSWORD:-postgres}" psql -h "${DB_HOST:-localhost}" -p "${DB_PORT:-5432}" -U "${DB_USERNAME:-postgres}" -d "${DB_NAME:-delivery_app}" -c "SELECT 1;" &> /dev/null; then
            print_status "Database connection successful"
        else
            print_error "Database connection failed"
            echo "Trying to connect as postgres superuser..."
            if sudo -u postgres psql -c "SELECT 1;" &> /dev/null; then
                print_status "Superuser connection works"
            else
                print_error "Superuser connection also failed"
            fi
        fi
    else
        print_warning "No .env file found, cannot test connection"
    fi
else
    print_error "PostgreSQL client not installed"
fi

# Step 5: Check if database and tables exist
echo ""
print_status "Step 5: Checking database and tables"
if [ -f ".env" ]; then
    source .env
    DB_NAME="${DB_NAME:-delivery_app}"
    
    if sudo -u postgres psql -c "SELECT datname FROM pg_database WHERE datname = '$DB_NAME';" | grep -q "$DB_NAME"; then
        print_status "Database '$DB_NAME' exists"
        
        # Check if tables exist
        if PGPASSWORD="${DB_PASSWORD:-postgres}" psql -h "${DB_HOST:-localhost}" -p "${DB_PORT:-5432}" -U "${DB_USERNAME:-postgres}" -d "$DB_NAME" -c "\dt" &> /dev/null; then
            print_status "Tables exist in database"
        else
            print_warning "No tables found in database"
            echo "You may need to run the initial schema:"
            echo "  psql -h localhost -U postgres -d $DB_NAME -f src/database/migrations/001-initial-schema.sql"
        fi
    else
        print_error "Database '$DB_NAME' does not exist"
        echo "Creating database..."
        sudo -u postgres createdb "$DB_NAME"
        print_status "Database '$DB_NAME' created"
    fi
fi

# Step 6: Check Node.js and npm
echo ""
print_status "Step 6: Checking Node.js and npm"
if command -v node &> /dev/null; then
    print_status "Node.js is installed: $(node --version)"
else
    print_error "Node.js not installed"
fi

if command -v npm &> /dev/null; then
    print_status "npm is installed: $(npm --version)"
else
    print_error "npm not installed"
fi

# Step 7: Check if application is built
echo ""
print_status "Step 7: Checking application build"
if [ -d "dist" ]; then
    print_status "dist directory exists"
    if [ -f "dist/main.js" ]; then
        print_status "main.js exists in dist"
    else
        print_error "main.js not found in dist"
    fi
else
    print_warning "dist directory not found"
    echo "You may need to build the application:"
    echo "  npm run build"
fi

# Step 8: Check PM2
echo ""
print_status "Step 8: Checking PM2"
if command -v pm2 &> /dev/null; then
    print_status "PM2 is installed: $(pm2 --version)"
    
    # Check if app is running
    if pm2 list | grep -q "delivery-api"; then
        print_status "Application is running in PM2"
        pm2 list
    else
        print_warning "Application not running in PM2"
    fi
else
    print_warning "PM2 not installed"
    echo "Install PM2 with: npm install -g pm2"
fi

# Step 9: Create production environment file
echo ""
print_status "Step 9: Setting up production environment"
if [ ! -f ".env.production" ]; then
    print_warning "Creating .env.production file"
    cat > .env.production << EOF
# Production Environment Variables
NODE_ENV=production
PORT=3000

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_NAME=delivery_app

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# CORS Origins
CORS_ORIGINS=http://localhost:3000,http://localhost:3001

# Logging
LOG_LEVEL=info

# Rate Limiting
RATE_LIMIT_TTL=60000
RATE_LIMIT_MAX=100

# Session Configuration
SESSION_SECRET=your_session_secret_key_here

# Database Pool Configuration
DB_POOL_MIN=2
DB_POOL_MAX=10
DB_POOL_ACQUIRE_TIMEOUT=60000
DB_POOL_IDLE_TIMEOUT=10000

# File Upload Configuration
MAX_FILE_SIZE=5242880
UPLOAD_PATH=./uploads

# Security Configuration
BCRYPT_ROUNDS=12
JWT_EXPIRES_IN=7d
OTP_EXPIRES_IN=300

# API Configuration
API_VERSION=v1
API_PREFIX=api

# Development Tools (disabled in production)
DEBUG_MODE=false
ENABLE_SWAGGER=false
ENABLE_CORS=true
ENABLE_LOGGING=true

# Mock services (disabled in production)
MOCK_SMS=false
MOCK_EMAIL=false
MOCK_PAYMENTS=false
MOCK_PUSH_NOTIFICATIONS=false
EOF
    print_status ".env.production file created"
    print_warning "Please update the values in .env.production with your actual configuration"
else
    print_status ".env.production file already exists"
fi

# Step 10: Create PM2 ecosystem file
echo ""
print_status "Step 10: Creating PM2 ecosystem file"
if [ ! -f "ecosystem.config.js" ]; then
    cat > ecosystem.config.js << EOF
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
EOF
    print_status "ecosystem.config.js created"
else
    print_status "ecosystem.config.js already exists"
fi

# Step 11: Create logs directory
echo ""
print_status "Step 11: Creating logs directory"
mkdir -p logs
print_status "logs directory created"

# Step 12: Final recommendations
echo ""
print_status "Step 12: Final recommendations"
echo "====================================="
echo ""
echo "1. Update .env.production with your actual database credentials"
echo "2. Build the application: npm run build"
echo "3. Start with PM2: pm2 start ecosystem.config.js --env production"
echo "4. Save PM2 configuration: pm2 save"
echo "5. Setup PM2 to start on boot: pm2 startup"
echo ""
echo "To test the application:"
echo "  curl http://localhost:3000/health"
echo ""
echo "To view logs:"
echo "  pm2 logs delivery-api"
echo ""
echo "To restart the application:"
echo "  pm2 restart delivery-api"
echo ""

print_status "Deployment script completed!" 