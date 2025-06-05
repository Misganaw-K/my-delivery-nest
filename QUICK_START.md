# 🚀 Quick Start Guide

## Prerequisites
- Node.js 18+
- PostgreSQL database
- Vercel account (for deployment)

## 1. Environment Setup

All environment variables are already configured in your Vercel project:
- ✅ Database credentials
- ✅ JWT secret
- ✅ Twilio credentials (optional)
- ✅ Node environment

## 2. Local Development

\`\`\`bash
# Install dependencies
npm install

# Run deployment check
npm run deployment-check

# Start development server
npm run start:dev
\`\`\`

## 3. Database Setup

### Option A: Vercel Postgres (Recommended)
\`\`\`bash
# Install Vercel CLI
npm i -g vercel

# Add Postgres to your project
vercel postgres create

# Connect to your database
vercel postgres connect
\`\`\`

### Option B: External Database
Use the SQL file in \`src/database/migrations/001-initial-schema.sql\`

## 4. Create Admin User

\`\`\`bash
# Create default admin
npm run create-admin
\`\`\`

**Default Admin Credentials:**
- Email: admin@deliveryapp.com
- Password: admin123

## 5. Deploy to Vercel

\`\`\`bash
# Deploy to production
vercel --prod
\`\`\`

## 6. Test Your Deployment

\`\`\`bash
# Test API endpoints
API_URL=https://your-app.vercel.app npm run test-api
\`\`\`

## 📱 API Endpoints

### Authentication
- \`POST /auth/send-otp\` - Send OTP to phone
- \`POST /auth/verify-otp\` - Verify OTP
- \`POST /auth/admin/login\` - Admin login

### Health Checks
- \`GET /health\` - API health
- \`GET /health/database\` - Database health

### Documentation
- \`GET /api/docs\` - Swagger documentation

## 🧪 Testing

### Test Admin Login
\`\`\`bash
curl -X POST https://your-app.vercel.app/auth/admin/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@deliveryapp.com","password":"admin123"}'
\`\`\`

### Test OTP (Development)
\`\`\`bash
curl -X POST https://your-app.vercel.app/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber":"+1234567890"}'
\`\`\`

## 📱 Frontend Integration

### Base URL
\`\`\`javascript
const API_BASE_URL = 'https://your-app.vercel.app'
\`\`\`

### Authentication
\`\`\`javascript
// Admin login
const response = await fetch(\`\${API_BASE_URL}/auth/admin/login\`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password })
})

// Use token in subsequent requests
const headers = {
  'Authorization': \`Bearer \${token}\`,
  'Content-Type': 'application/json'
}
\`\`\`

## 🔧 Configuration

### SMS Setup (Optional)
1. Create Twilio account
2. Get Account SID, Auth Token, and Phone Number
3. Update environment variables in Vercel

### Production Checklist
- [ ] Update CORS origins in \`src/main.ts\`
- [ ] Configure proper JWT secret
- [ ] Set up database backups
- [ ] Configure monitoring/logging
- [ ] Test all endpoints

## 🆘 Need Help?

1. Check \`/health\` endpoint for system status
2. Review Vercel function logs
3. Verify environment variables
4. Check database connectivity

Your delivery app backend is now ready! 🎉
