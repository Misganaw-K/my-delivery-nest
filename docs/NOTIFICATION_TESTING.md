# Notification System Testing Guide

This guide will help you test the notification system with Firebase FCM tokens and in-app notifications.

## Prerequisites

1. **Firebase Setup**: Ensure you have Firebase project configured
2. **Environment Variables**: Set up your `.env` file with Firebase credentials
3. **Database**: Make sure the notification tables are created
4. **Mock Mode**: For testing without real Firebase, set `MOCK_FCM=true` in your `.env`

## Environment Configuration

Create or update your `.env` file:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_NAME=delivery_app

# Application Configuration
PORT=3000
NODE_ENV=development

# JWT Configuration
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=24h

# Firebase Configuration (for real push notifications)
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour private key here\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com

# Mock FCM for testing (set to 'true' to mock Firebase)
MOCK_FCM=true
```

## Testing Steps

### 1. Start the Application

```bash
npm run start:dev
```

### 2. Create a Test User

First, create a user through your authentication system or directly in the database:

```sql
INSERT INTO users (
  id, 
  email, 
  password, 
  role, 
  fcmToken, 
  pushNotificationsEnabled,
  "createdAt",
  "updatedAt"
) VALUES (
  gen_random_uuid(),
  'test@example.com',
  '$2b$10$hashedpassword',
  'CUSTOMER',
  'your_fcm_token_here',
  true,
  NOW(),
  NOW()
);
```

### 3. Get JWT Token

Authenticate and get a JWT token for API requests.

### 4. Test FCM Token Update

```bash
curl -X POST http://localhost:3000/notifications/fcm-token \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "fcmToken": "your_fcm_token_here"
  }'
```

### 5. Test Push Notifications

#### Test Direct Push Notification

```bash
curl -X POST http://localhost:3000/notifications/test/push \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Push Notification",
    "message": "This is a test push notification",
    "fcmToken": "your_fcm_token_here"
  }'
```

#### Test In-App Notification

```bash
curl -X POST http://localhost:3000/notifications/test/in-app \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test In-App Notification",
    "message": "This is a test in-app notification",
    "type": "SYSTEM_ANNOUNCEMENT"
  }'
```

#### Test System Announcement

```bash
curl -X POST http://localhost:3000/notifications/test/system-announcement \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "System Maintenance",
    "message": "System will be down for maintenance from 2-4 AM",
    "targetRoles": ["CUSTOMER", "DRIVER"]
  }'
```

#### Test New Order Notification

```bash
curl -X POST http://localhost:3000/notifications/test/new-order \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "order-123",
    "pickupAddress": "123 Main St, City",
    "amount": 25.50
  }'
```

### 6. Test Notification Management

#### Get User Notifications

```bash
curl -X GET "http://localhost:3000/notifications?page=1&limit=10" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Get Unread Count

```bash
curl -X GET http://localhost:3000/notifications/unread-count \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Mark Notification as Read

```bash
curl -X PUT http://localhost:3000/notifications/NOTIFICATION_ID/read \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Mark All as Read

```bash
curl -X PUT http://localhost:3000/notifications/mark-all-read \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Update Notification Preferences

```bash
curl -X POST http://localhost:3000/notifications/preferences \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "pushNotificationsEnabled": true,
    "emailNotificationsEnabled": false,
    "smsNotificationsEnabled": true
  }'
```

## Testing with Real FCM Tokens

### 1. Get FCM Token from Mobile App

To test with real push notifications, you need a valid FCM token from a mobile app:

1. **Android**: Use Firebase Console to get a test token
2. **iOS**: Use Firebase Console or get from your mobile app
3. **Web**: Use Firebase Web SDK to get a token

### 2. Test with Real Firebase

1. Set `MOCK_FCM=false` in your `.env`
2. Ensure Firebase credentials are correct
3. Use a real FCM token in your tests

### 3. Verify Push Notifications

- **Android**: Check device notifications
- **iOS**: Check device notifications
- **Web**: Check browser notifications (if enabled)

## Testing Event-Driven Notifications

### 1. Test Order Events

You can trigger events manually to test the notification system:

```typescript
// In your order service
this.eventEmitter.emit('order.created', {
  orderId: 'order-123',
  customerId: 'customer-id',
  pickupAddress: '123 Main St',
  amount: 25.50,
  estimatedDistance: 5.2
});

this.eventEmitter.emit('order.status.updated', {
  orderId: 'order-123',
  customerId: 'customer-id',
  driverId: 'driver-id',
  status: 'IN_PROGRESS',
  previousStatus: 'CONFIRMED'
});
```

### 2. Test Driver Events

```typescript
this.eventEmitter.emit('driver.assigned', {
  orderId: 'order-123',
  customerId: 'customer-id',
  driverId: 'driver-id',
  driverName: 'John Doe'
});
```

## Mock Mode Testing

When `MOCK_FCM=true`, the system will:

1. Log mock FCM messages instead of sending real push notifications
2. Still create in-app notifications in the database
3. Allow you to test the notification flow without Firebase setup

Example mock output:
```
[MOCK FCM] Would send to token your_token_here: {
  title: "Test Push Notification",
  body: "This is a test push notification",
  data: { type: "test", timestamp: "2024-01-01T12:00:00.000Z" }
}
```

## Troubleshooting

### Common Issues

1. **"Firebase not available"**: Check Firebase credentials in `.env`
2. **"Invalid FCM token format"**: Ensure FCM token is at least 100 characters
3. **"User not found"**: Make sure user exists in database
4. **"Push notifications disabled"**: Check `pushNotificationsEnabled` field

### Debug Steps

1. Check application logs for detailed error messages
2. Verify database connections and table structure
3. Test Firebase credentials separately
4. Validate FCM token format and length

## API Reference

### Notification Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/notifications` | Create notification |
| GET | `/notifications` | Get user notifications |
| GET | `/notifications/unread-count` | Get unread count |
| PUT | `/notifications/:id` | Update notification |
| PUT | `/notifications/:id/read` | Mark as read |
| PUT | `/notifications/:id/archive` | Mark as archived |
| PUT | `/notifications/mark-all-read` | Mark all as read |
| DELETE | `/notifications/:id` | Delete notification |
| POST | `/notifications/fcm-token` | Update FCM token |
| POST | `/notifications/preferences` | Update preferences |

### Test Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/notifications/test/push` | Test push notification |
| POST | `/notifications/test/in-app` | Test in-app notification |
| POST | `/notifications/test/system-announcement` | Test system announcement |
| POST | `/notifications/test/new-order` | Test new order notification |

## Next Steps

1. **Mobile App Integration**: Implement FCM token registration in your mobile app
2. **Real Firebase Setup**: Configure Firebase project for production
3. **Notification Templates**: Create notification templates for different scenarios
4. **Analytics**: Add notification analytics and tracking
5. **Rate Limiting**: Implement rate limiting for notification endpoints 