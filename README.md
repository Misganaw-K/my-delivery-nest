# 🚀 Delivery App Backend

A comprehensive delivery app backend built with NestJS, TypeORM, and PostgreSQL featuring role-based authentication, real-time tracking, and a complete delivery management system.

## 🌟 Features

### Authentication System
- **Admin Users**: Email/password authentication
- **Drivers & Customers**: Phone number authentication with OTP verification
- JWT token-based authorization
- Role-based access control (Admin, Driver, Customer)

### Core Functionality
- **Order Management**: Create, track, and manage delivery orders
- **Real-time Tracking**: WebSocket-based live location tracking
- **Vehicle Management**: Driver vehicle registration and approval system
- **Revenue Analytics**: Comprehensive earnings and statistics tracking
- **Notification System**: Push notifications and real-time updates

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL database
- Twilio account (optional, for SMS)

### Installation

\`\`\`bash
# Clone the repository
git clone https://github.com/yourusername/delivery-app-backend.git
cd delivery-app-backend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your credentials

# Run deployment check
npm run deployment-check

# Create admin user
npm run create-admin

# Start development server
npm run start:dev
\`\`\`

### Using the Setup Script

\`\`\`bash
# Make the script executable
chmod +x setup.sh

# Run the setup script
./setup.sh
\`\`\`

## 🔧 Environment Variables

Create a `.env` file in the root directory with the following variables:

\`\`\`
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_NAME=delivery_app

# JWT Configuration
JWT_SECRET=your_jwt_secret

# Application Configuration
NODE_ENV=development
PORT=3000

# Twilio Configuration (optional)
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=your_twilio_phone
\`\`\`

## 📚 API Documentation

Once the application is running, visit:
- **Swagger UI**: http://localhost:3000/api/docs

## 🧪 Testing

\`\`\`bash
# Run tests
npm test

# Run e2e tests
npm run test:e2e

# Test API endpoints
npm run test-api
\`\`\`

## 🚀 Deployment

### Vercel Deployment

\`\`\`bash
# Install Vercel CLI
npm i -g vercel

# Deploy to Vercel
vercel --prod
\`\`\`

### Docker Deployment

\`\`\`bash
# Build Docker image
docker build -t delivery-app-backend .

# Run Docker container
docker run -p 3000:3000 delivery-app-backend
\`\`\`

## 📱 API Endpoints

### Authentication
- `POST /auth/send-otp` - Send OTP to phone
- `POST /auth/verify-otp` - Verify OTP
- `POST /auth/complete-registration` - Complete registration
- `POST /auth/admin/login` - Admin login
- `POST /auth/admin/create` - Create admin user

### Users
- `GET /users/profile` - Get user profile
- `PUT /users/profile` - Update user profile
- `GET /users` - Get all users (Admin)
- `PUT /users/:id/toggle-status` - Toggle user status

### Orders
- `POST /orders` - Create order
- `GET /orders/my-orders` - Get customer orders
- `GET /orders/:id` - Get order details

### Delivery
- `GET /delivery/available-orders` - Get available orders
- `POST /delivery/accept-order/:id` - Accept order
- `PUT /delivery/:id/status` - Update delivery status
- `GET /delivery/earnings` - Get driver earnings

### Vehicles
- `POST /vehicles` - Register vehicle
- `GET /vehicles/my-vehicle` - Get driver vehicle
- `PUT /vehicles/:id` - Update vehicle
- `PUT /vehicles/:id/approve` - Approve vehicle

### Health
- `GET /health` - Health check
- `GET /health/database` - Database health check

## 📊 Database Schema

\`\`\`
users
  ├── id (UUID)
  ├── email (VARCHAR)
  ├── password (VARCHAR)
  ├── phoneNumber (VARCHAR)
  ├── fullName (VARCHAR)
  ├── role (ENUM)
  ├── isPhoneVerified (BOOLEAN)
  ├── isEmailVerified (BOOLEAN)
  └── ...

orders
  ├── id (UUID)
  ├── customerId (UUID)
  ├── pickupAddress (TEXT)
  ├── deliveryAddress (TEXT)
  ├── status (ENUM)
  └── ...

deliveries
  ├── id (UUID)
  ├── orderId (UUID)
  ├── driverId (UUID)
  ├── status (ENUM)
  └── ...

vehicles
  ├── id (UUID)
  ├── driverId (UUID)
  ├── vehicleType (VARCHAR)
  ├── status (ENUM)
  └── ...
\`\`\`

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

This project is licensed under the MIT License.
