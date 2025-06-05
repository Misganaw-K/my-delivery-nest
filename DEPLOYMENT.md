# Deployment Guide

## 🚀 Quick Start

### 1. Environment Setup
Ensure all environment variables are configured in your Vercel project:

- `DB_HOST` - PostgreSQL host
- `DB_PORT` - PostgreSQL port (usually 5432)
- `DB_USERNAME` - Database username
- `DB_PASSWORD` - Database password
- `DB_NAME` - Database name
- `JWT_SECRET` - Secret key for JWT tokens
- `TWILIO_ACCOUNT_SID` - Twilio account SID (for SMS)
- `TWILIO_AUTH_TOKEN` - Twilio auth token
- `TWILIO_PHONE_NUMBER` - Twilio phone number
- `NODE_ENV` - Set to 'production'

### 2. Database Setup

#### Option A: Using Vercel Postgres
\`\`\`bash
# Install Vercel CLI
npm i -g vercel

# Add Postgres to your project
vercel postgres create
\`\`\`

#### Option B: External PostgreSQL
Use any PostgreSQL provider (AWS RDS, Google Cloud SQL, etc.)

### 3. Deploy to Vercel

\`\`\`bash
# Install Vercel CLI if not already installed
npm i -g vercel

# Deploy
vercel --prod
\`\`\`

### 4. Initialize Database

After deployment, run the database migrations:

\`\`\`bash
# Connect to your database and run the SQL from:
# src/database/migrations/001-initial-schema.sql
\`\`\`

### 5. Create Admin User

\`\`\`bash
# Run the admin creation script
npm run create-admin
\`\`\`

## 📱 Frontend Integration

### API Base URL
\`\`\`javascript
const API_BASE_URL = 'https://your-app.vercel.app'
\`\`\`

### Authentication Headers
\`\`\`javascript
const headers = {
  'Authorization': `Bearer ${token}`,
  'Content-Type': 'application/json'
}
\`\`\`

## 🔧 Production Considerations

### Security
- [ ] Update CORS origins in `main.ts`
- [ ] Configure proper JWT secret
- [ ] Set up SSL/TLS certificates
- [ ] Enable rate limiting
- [ ] Configure proper logging

### Performance
- [ ] Set up database connection pooling
- [ ] Configure Redis for caching
- [ ] Enable compression
- [ ] Set up CDN for static assets

### Monitoring
- [ ] Set up error tracking (Sentry)
- [ ] Configure application monitoring
- [ ] Set up database monitoring
- [ ] Configure alerts

## 🧪 Testing Deployment

### Health Checks
\`\`\`bash
# Check API health
curl https://your-app.vercel.app/health

# Check database connectivity
curl https://your-app.vercel.app/health/database
\`\`\`

### API Testing
\`\`\`bash
# Test admin login
curl -X POST https://your-app.vercel.app/auth/admin/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@deliveryapp.com","password":"admin123"}'

# Test OTP sending (replace with valid phone number)
curl -X POST https://your-app.vercel.app/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber":"+1234567890"}'
\`\`\`

## 📚 API Documentation

Once deployed, your API documentation will be available at:
`https://your-app.vercel.app/api/docs`

## 🔄 CI/CD Pipeline

### GitHub Actions (Optional)
Create `.github/workflows/deploy.yml`:

\`\`\`yaml
name: Deploy to Vercel
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
          vercel-args: '--prod'
\`\`\`

## 🆘 Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check environment variables
   - Verify database credentials
   - Ensure database is accessible

2. **JWT Token Issues**
   - Verify JWT_SECRET is set
   - Check token expiration
   - Validate token format

3. **SMS Not Sending**
   - Verify Twilio credentials
   - Check phone number format
   - Review Twilio console logs

4. **CORS Errors**
   - Update allowed origins in main.ts
   - Check request headers
   - Verify protocol (http vs https)

### Logs and Debugging
\`\`\`bash
# View Vercel function logs
vercel logs

# Check specific deployment
vercel logs [deployment-url]
