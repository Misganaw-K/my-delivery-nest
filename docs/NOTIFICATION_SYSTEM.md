# Notification System Documentation

## Overview

The notification system provides comprehensive in-app and push notification capabilities for the delivery app. It supports real-time notifications for various events like new orders, status updates, driver assignments, and more.

## Features

### 🚀 Core Features

- **In-App Notifications**: Store and manage notifications in the database
- **Push Notifications**: Send real-time push notifications via Firebase Cloud Messaging
- **Event-Driven**: Automatic notifications triggered by system events
- **Multi-User Support**: Send notifications to specific users, multiple users, or topics
- **Status Management**: Track read/unread/archived status
- **Rich Data**: Support for custom data, images, and action URLs
- **Preferences**: User-configurable notification preferences

### 📱 Notification Types

1. **NEW_ORDER** - New delivery order available for drivers
2. **ORDER_STATUS_UPDATE** - Order status changes
3. **DRIVER_ASSIGNED** - Driver assigned to an order
4. **ORDER_COMPLETED** - Order completed successfully
5. **ORDER_CANCELLED** - Order cancelled
6. **PAYMENT_RECEIVED** - Payment received for an order
7. **PROMO_CODE** - New promo code available
8. **SYSTEM_ANNOUNCEMENT** - System-wide announcements
9. **DRIVER_AVAILABLE** - Driver status changes
10. **DRIVER_OFFLINE** - Driver goes offline
11. **RATING_RECEIVED** - New rating received
12. **EARNING_UPDATE** - Driver earnings updated

## Architecture

### Components

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Event Emitter │───▶│  Event Handlers  │───▶│ Notification DB │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │ Firebase FCM     │
                       │ Push Notifications│
                       └──────────────────┘
```

### Database Schema

#### Notifications Table
```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY,
  userId UUID NOT NULL,
  type notification_type_enum NOT NULL,
  title VARCHAR NOT NULL,
  message TEXT NOT NULL,
  status notification_status_enum DEFAULT 'UNREAD',
  data JSONB,
  orderId UUID,
  driverId UUID,
  imageUrl VARCHAR,
  actionUrl VARCHAR,
  isPushSent BOOLEAN DEFAULT false,
  readAt TIMESTAMP,
  archivedAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT now(),
  updatedAt TIMESTAMP DEFAULT now()
);
```

#### User Table Updates
```sql
ALTER TABLE users ADD COLUMN fcmToken VARCHAR;
ALTER TABLE users ADD COLUMN pushNotificationsEnabled BOOLEAN DEFAULT true;
ALTER TABLE users ADD COLUMN emailNotificationsEnabled BOOLEAN DEFAULT true;
ALTER TABLE users ADD COLUMN smsNotificationsEnabled BOOLEAN DEFAULT true;
ALTER TABLE users ADD COLUMN lastLoginAt TIMESTAMP;
```

## API Endpoints

### Authentication
All endpoints require JWT authentication.

### Get User Notifications
```http
GET /api/v1/notifications?page=1&limit=20&status=UNREAD
```

**Response:**
```json
{
  "notifications": [
    {
      "id": "uuid",
      "userId": "uuid",
      "type": "NEW_ORDER",
      "title": "New Order Available",
      "message": "New delivery order from 123 Main St",
      "status": "UNREAD",
      "data": { "orderId": "uuid", "amount": 25.50 },
      "orderId": "uuid",
      "driverId": null,
      "imageUrl": null,
      "actionUrl": null,
      "isPushSent": true,
      "readAt": null,
      "archivedAt": null,
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z"
    }
  ],
  "total": 1
}
```

### Get Unread Count
```http
GET /api/v1/notifications/unread-count
```

**Response:**
```json
{
  "count": 5
}
```

### Mark as Read
```http
PUT /api/v1/notifications/{id}/read
```

### Mark as Archived
```http
PUT /api/v1/notifications/{id}/archive
```

### Mark All as Read
```http
PUT /api/v1/notifications/mark-all-read
```

### Delete Notification
```http
DELETE /api/v1/notifications/{id}
```

### Update FCM Token
```http
POST /api/v1/notifications/fcm-token
Content-Type: application/json

{
  "fcmToken": "firebase-fcm-token-here"
}
```

### Update Notification Preferences
```http
POST /api/v1/notifications/preferences
Content-Type: application/json

{
  "pushNotificationsEnabled": true,
  "emailNotificationsEnabled": true,
  "smsNotificationsEnabled": false
}
```

## Event System

### Available Events

The system automatically triggers notifications for these events:

#### Order Events
- `order.created` - New order created
- `order.status.updated` - Order status changed
- `order.completed` - Order completed
- `order.cancelled` - Order cancelled
- `driver.assigned` - Driver assigned to order

#### Payment Events
- `payment.received` - Payment received

#### Driver Events
- `driver.status.changed` - Driver online/offline status
- `rating.received` - New rating received
- `earning.updated` - Driver earnings updated

#### System Events
- `promo.code.generated` - New promo code
- `system.announcement` - System announcement

### Emitting Events

```typescript
// In your service
import { EventEmitter2 } from '@nestjs/event-emitter';

constructor(private eventEmitter: EventEmitter2) {}

// Emit event
this.eventEmitter.emit('order.created', new NewOrderEvent(
  orderId,
  customerId,
  pickupAddress,
  amount,
  estimatedDistance
));
```

## Firebase Integration

### Configuration

Set these environment variables:
```env
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
```

### Push Notification Features

- **Single User**: Send to specific user
- **Multiple Users**: Send to multiple users efficiently
- **Topics**: Send to users subscribed to topics
- **Rich Notifications**: Support for images, custom data
- **Platform Specific**: Android and iOS optimized

## Usage Examples

### Creating Notifications Programmatically

```typescript
// In your service
import { NotificationService } from '../notification/notification.service';

constructor(private notificationService: NotificationService) {}

// Create notification
await this.notificationService.createNotification({
  userId: 'user-uuid',
  type: NotificationType.NEW_ORDER,
  title: 'New Order Available',
  message: 'New delivery order from 123 Main St',
  data: { orderId: 'order-uuid', amount: 25.50 },
  orderId: 'order-uuid'
});
```

### Sending Push Notifications

```typescript
// Send to specific user
await this.notificationService.sendPushNotificationToUser(userId, {
  title: 'New Order',
  body: 'You have a new delivery order',
  data: { orderId: '123' }
});

// Send to multiple users
await this.notificationService.sendPushNotificationToUsers([userId1, userId2], {
  title: 'System Update',
  body: 'App will be down for maintenance'
});

// Send to topic
await this.notificationService.sendPushNotificationToTopic('drivers', {
  title: 'New Order Available',
  body: 'Check for new orders'
});
```

### System Announcements

```typescript
await this.notificationService.sendSystemAnnouncement({
  title: 'App Update',
  message: 'New features available in version 2.0',
  targetRoles: [UserRole.DRIVER] // Send to all drivers
});
```

## Mobile Integration

### Android (Kotlin)

```kotlin
// Get FCM token
FirebaseMessaging.getInstance().token.addOnCompleteListener { task ->
    if (task.isSuccessful) {
        val token = task.result
        // Send to backend
        apiService.updateFcmToken(token)
    }
}

// Handle notifications
class MyFirebaseMessagingService : FirebaseMessagingService() {
    override fun onMessageReceived(remoteMessage: RemoteMessage) {
        // Show notification
        showNotification(remoteMessage.notification?.title, remoteMessage.notification?.body)
        
        // Handle data
        val orderId = remoteMessage.data["orderId"]
        if (orderId != null) {
            // Navigate to order details
            navigateToOrder(orderId)
        }
    }
}
```

### iOS (Swift)

```swift
import FirebaseMessaging

// Get FCM token
Messaging.messaging().token { token, error in
    if let token = token {
        // Send to backend
        apiService.updateFcmToken(token: token)
    }
}

// Handle notifications
extension AppDelegate: MessagingDelegate {
    func messaging(_ messaging: Messaging, didReceiveRegistrationToken fcmToken: String?) {
        if let token = fcmToken {
            // Send to backend
            apiService.updateFcmToken(token: token)
        }
    }
}
```

## Testing

### Unit Tests

```typescript
describe('NotificationService', () => {
  it('should create notification', async () => {
    const result = await service.createNotification({
      userId: 'user-id',
      type: NotificationType.NEW_ORDER,
      title: 'Test',
      message: 'Test message'
    });
    
    expect(result.title).toBe('Test');
  });
});
```

### Integration Tests

```typescript
describe('NotificationController', () => {
  it('should get user notifications', async () => {
    const response = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${token}`);
    
    expect(response.status).toBe(200);
    expect(response.body.notifications).toBeDefined();
  });
});
```

### Manual Testing

1. **Create Test Notification**:
   ```bash
   curl -X POST http://localhost:3000/api/v1/notifications \
     -H "Authorization: Bearer YOUR_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "userId": "user-uuid",
       "type": "SYSTEM_ANNOUNCEMENT",
       "title": "Test Notification",
       "message": "This is a test notification"
     }'
   ```

2. **Get Notifications**:
   ```bash
   curl -X GET http://localhost:3000/api/v1/notifications \
     -H "Authorization: Bearer YOUR_TOKEN"
   ```

## Performance Considerations

### Database Optimization

- Indexes on `userId`, `status`, `createdAt`
- Pagination for large notification lists
- Archive old notifications periodically

### Firebase Optimization

- Batch send to multiple users
- Use topics for broadcast messages
- Monitor rate limits (1M/day free tier)

### Caching

- Cache unread counts
- Cache user preferences
- Use Redis for high-frequency operations

## Monitoring and Analytics

### Metrics to Track

- Notification delivery rates
- Read rates by type
- Push notification success rates
- User engagement with notifications

### Logging

```typescript
// Log notification events
this.logger.log(`Notification sent to user ${userId}: ${notification.title}`);
this.logger.error(`Failed to send notification: ${error.message}`);
```

## Security Considerations

1. **Authentication**: All endpoints require JWT authentication
2. **Authorization**: Users can only access their own notifications
3. **Input Validation**: All inputs are validated using DTOs
4. **Rate Limiting**: Implement rate limiting on notification endpoints
5. **Firebase Security**: Keep service account keys secure

## Troubleshooting

### Common Issues

1. **Notifications not appearing**: Check FCM token validity
2. **Push notifications failing**: Verify Firebase configuration
3. **Database errors**: Check migration status
4. **Event handlers not working**: Verify event emitter configuration

### Debug Steps

1. Check application logs
2. Verify Firebase Console for delivery reports
3. Test with Firebase Console test messages
4. Check database for notification records
5. Verify environment variables

## Future Enhancements

- **Email Notifications**: Integrate with email service
- **SMS Notifications**: Integrate with SMS service
- **Notification Templates**: Template-based notifications
- **Advanced Filtering**: Filter by type, date, status
- **Bulk Operations**: Bulk mark as read/archive
- **Notification Analytics**: Detailed analytics dashboard
- **Web Push**: Browser push notifications
- **Rich Media**: Support for videos, GIFs
- **Scheduled Notifications**: Send notifications at specific times
- **Geographic Targeting**: Location-based notifications 