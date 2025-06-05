# Environment Setup Guide

This guide explains how to set up your environment variables for the delivery API.

## Required Environment Variables

### 🌐 Application
```
NODE_ENV=development
PORT=3000
```

### 📊 Database
```
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_NAME=delivery_db
```

### 🔒 JWT Authentication
```
JWT_SECRET=your-jwt-secret-key
```

### 📧 Email (SMTP)
```
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-smtp-username
SMTP_PASS=your-smtp-password
SMTP_FROM=noreply@example.com
```

### 📁 File Upload
```
UPLOAD_DIR=uploads
MAX_FILE_SIZE=5242880 # 5MB
```

### ⚡ Rate Limiting
```
THROTTLE_TTL=60
THROTTLE_LIMIT=100
```

### 💾 Cache
```
CACHE_TTL=3600
```

### 📝 Logging
```
LOG_LEVEL=debug
```

## Setup Instructions

1. Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

2. Update the values in `.env` with your actual configuration

### Database Setup
1. Install PostgreSQL if not already installed
2. Create a new database
3. Update DB_* variables with your database credentials

### Email Setup
1. Set up an SMTP server or use a service like SendGrid/Mailgun
2. Update SMTP_* variables with your email service credentials

## Verification Steps

1. Verify database connection:
```bash
npm run typeorm:show
```

2. Verify email configuration:
```bash
npm run test:email
```

3. Check application logs:
```bash
npm run start:dev
```

## Troubleshooting

### Common Issues

#### Database Connection Failed
- Check if PostgreSQL is running
- Verify credentials are correct
- Ensure database exists

#### Email Sending Failed
- Check SMTP credentials
- Verify port is not blocked
- Test with a different email service

## Security Notes

- Never commit `.env` file to version control
- Use strong passwords for all services
- Regularly rotate credentials
- Use appropriate security headers in production

## Production Deployment

For production deployment:

1. Use secure values for all credentials
2. Enable SSL/TLS for database connections
3. Use production-grade email service
4. Set appropriate rate limits
5. Configure proper logging levels
