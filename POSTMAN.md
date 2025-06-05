# Shega Delivery API - Postman Collection

This document provides comprehensive documentation for using the Postman collection to test the Shega Delivery API.

## Setup Instructions

1. Import the Collection:
   - Open Postman
   - Click "Import" button
   - Select the `postman_collection.json` file
   - The collection "Shega Delivery API" will be imported

2. Set up Environment Variables:
   - Create a new environment in Postman
   - Add the following variables:
     - `base_url`: Your API base URL (default: http://localhost:3000)
     - `access_token`: Will be automatically set after successful login

## Authentication Flows

### Customer Authentication
1. Phone Login:
   - Use "Customer Phone Login" to request OTP
   - Use "Verify Customer OTP" to get access token
   - For new users, complete registration with profile details

### Driver Authentication
1. Phone Login:
   - Use "Driver Phone Login" to request OTP
   - Use "Verify Customer OTP" with userType="driver"
   - For new drivers, complete registration with vehicle details

### Admin Authentication
1. Email Login:
   - Use "Admin Login" with email and password
   - Super admin can create new admin users

### Password Management
- Forgot Password: Request password reset link
- Reset Password: Set new password with reset token
- Change Password: Update password when logged in

## Available Endpoints

### Auth Module

#### Admin Authentication
- POST /auth/admin/login
- POST /auth/admin/create

#### Customer Authentication
- POST /auth/customer/login
- POST /auth/customer/register
- POST /auth/verify-otp
- POST /auth/customer/complete-registration

#### Driver Authentication
- POST /auth/driver/login
- POST /auth/driver/register
- POST /auth/driver/complete-registration

#### Password Management
- POST /auth/forgot-password
- POST /auth/reset-password
- POST /auth/change-password

### Users Module

#### Customer Management
- GET /customers/profile
- PUT /customers/profile

#### Driver Management
- GET /drivers/profile
- PUT /drivers/profile
- PUT /drivers/location
- PUT /drivers/status

#### Admin Management
- GET /admin/users
- GET /admin/users/:id
- PUT /admin/users/:id/status

### Orders Module

#### Customer Operations
- POST /orders (Create Order)
- GET /orders (List Customer Orders)
- GET /orders/:id (Get Order Details)
- PUT /orders/:id/cancel (Cancel Order)

#### Admin Operations
- GET /admin/orders (List All Orders)
- GET /admin/orders/:id (Get Order Details)

### Delivery Module

#### Driver Operations
- GET /delivery/available-orders
- POST /delivery/accept-order/:orderId
- PUT /delivery/:id/status/:status
- GET /delivery/driver/current

#### Earnings Management
- GET /delivery/earnings
- GET /delivery/earnings/:period

#### Admin Operations
- GET /admin/deliveries
- GET /admin/deliveries/:id

## Request/Response Examples

### Customer Registration Flow

1. Request OTP:
```json
POST /auth/customer/register
{
    "phoneNumber": "+251911234567"
}
```
Response:
```json
{
    "message": "Registration OTP sent successfully",
    "isNewUser": true,
    "expiresAt": "2024-03-20T15:30:00Z"
}
```

2. Verify OTP:
```json
POST /auth/verify-otp
{
    "phoneNumber": "+251911234567",
    "otp": "123456",
    "userType": "customer"
}
```
Response:
```json
{
    "access_token": "eyJhbGciOiJ...",
    "user": {
        "id": "user_id",
        "phoneNumber": "+251911234567",
        "role": "customer",
        "isProfileComplete": false
    }
}
```

3. Complete Registration:
```json
POST /auth/customer/complete-registration
{
    "fullName": "John Doe",
    "email": "john@example.com",
    "address": "123 Main St",
    "latitude": 9.0222,
    "longitude": 38.7468
}
```
Response:
```json
{
    "message": "Profile completed successfully",
    "access_token": "eyJhbGciOiJ...",
    "user": {
        "id": "user_id",
        "phoneNumber": "+251911234567",
        "fullName": "John Doe",
        "email": "john@example.com",
        "role": "customer",
        "isProfileComplete": true
    }
}
```

### Order Management

1. Create Order:
```json
POST /orders
{
    "pickupAddress": "123 Main St",
    "pickupLatitude": 9.0222,
    "pickupLongitude": 38.7468,
    "deliveryAddress": "456 Park Ave",
    "deliveryLatitude": 9.0322,
    "deliveryLongitude": 38.7568,
    "deliveryType": "STANDARD",
    "description": "Fragile items",
    "customerNotes": "Please handle with care",
    "promoCode": "WELCOME10"
}
```
Response:
```json
{
    "id": "order_id",
    "status": "PENDING",
    "pickupAddress": "123 Main St",
    "deliveryAddress": "456 Park Ave",
    "amount": 25.50,
    "createdAt": "2024-03-20T15:00:00Z"
}
```

### Delivery Status Updates

1. Update Delivery Status:
```json
PUT /delivery/:id/status/PICKED_UP
```
Response:
```json
{
    "id": "delivery_id",
    "status": "PICKED_UP",
    "updatedAt": "2024-03-20T15:30:00Z"
}
```

## Error Handling

The API returns standard HTTP status codes:
- 200: Success
- 201: Created
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 500: Server Error

Error responses include a message explaining the error:
```json
{
    "statusCode": 400,
    "message": "Invalid input data",
    "error": "Bad Request"
}
```

## Rate Limiting

- API requests are rate-limited per user
- Authentication endpoints: 5 requests per minute
- Other endpoints: 60 requests per minute
- Rate limit headers are included in responses

## Best Practices

1. Token Management:
   - Store access tokens securely
   - Refresh tokens before expiry
   - Clear tokens on logout

2. Error Handling:
   - Implement proper error handling
   - Display user-friendly error messages
   - Log errors for debugging

3. Testing:
   - Test all endpoints with valid data
   - Test error scenarios
   - Validate response formats 