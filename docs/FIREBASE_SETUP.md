# Firebase Setup Guide for Push Notifications

This guide will help you set up Firebase Cloud Messaging (FCM) for push notifications in the delivery app.

## Prerequisites

1. A Google account
2. Access to Firebase Console
3. A Firebase project

## Step 1: Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project" or "Add project"
3. Enter a project name (e.g., "delivery-app-notifications")
4. Choose whether to enable Google Analytics (optional)
5. Click "Create project"

## Step 2: Generate Service Account Key

1. In your Firebase project, go to **Project Settings** (gear icon)
2. Click on the **Service accounts** tab
3. Click **Generate new private key**
4. Save the JSON file securely
5. **Important**: Never commit this file to version control

## Step 3: Configure Environment Variables

Add the following environment variables to your `.env` file:

```env
# Firebase Configuration
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour Firebase Private Key Here\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
```

### How to get these values:

1. **FIREBASE_PROJECT_ID**: Found in your Firebase project settings
2. **FIREBASE_PRIVATE_KEY**: From the service account JSON file, copy the `private_key` value
3. **FIREBASE_CLIENT_EMAIL**: From the service account JSON file, copy the `client_email` value

## Step 4: Mobile App Configuration

### For Android:

1. In Firebase Console, go to **Project Settings** > **General**
2. Add an Android app to your project
3. Download the `google-services.json` file
4. Place it in your Android app's `app/` directory
5. Add the following to your `app/build.gradle`:

```gradle
dependencies {
    implementation 'com.google.firebase:firebase-messaging:23.0.0'
}
```

### For iOS:

1. In Firebase Console, go to **Project Settings** > **General**
2. Add an iOS app to your project
3. Download the `GoogleService-Info.plist` file
4. Add it to your iOS project
5. Install Firebase pods:

```bash
pod 'Firebase/Messaging'
```

## Step 5: Client-Side Implementation

### Android (Kotlin/Java):

```kotlin
// Get FCM token
FirebaseMessaging.getInstance().token.addOnCompleteListener { task ->
    if (task.isSuccessful) {
        val token = task.result
        // Send this token to your backend
        sendTokenToServer(token)
    }
}

// Handle incoming messages
class MyFirebaseMessagingService : FirebaseMessagingService() {
    override fun onMessageReceived(remoteMessage: RemoteMessage) {
        // Handle notification here
        showNotification(remoteMessage.notification?.title, remoteMessage.notification?.body)
    }
}
```

### iOS (Swift):

```swift
import FirebaseMessaging

// Get FCM token
Messaging.messaging().token { token, error in
    if let token = token {
        // Send this token to your backend
        sendTokenToServer(token)
    }
}

// Handle incoming messages
extension AppDelegate: MessagingDelegate {
    func messaging(_ messaging: Messaging, didReceiveRegistrationToken fcmToken: String?) {
        if let token = fcmToken {
            // Send this token to your backend
            sendTokenToServer(token)
        }
    }
}
```

## Step 6: Backend Integration

The notification system is already integrated into the backend. Here's how to use it:

### Update FCM Token:

```typescript
// When user logs in or token refreshes
await notificationService.updateFcmToken(userId, fcmToken);
```

### Send Push Notification:

```typescript
// Send to specific user
await notificationService.sendPushNotificationToUser(userId, {
  title: "New Order",
  body: "You have a new delivery order",
  data: { orderId: "123" }
});

// Send to multiple users
await notificationService.sendPushNotificationToUsers([userId1, userId2], {
  title: "System Update",
  body: "App will be down for maintenance"
});

// Send to topic
await notificationService.sendPushNotificationToTopic("drivers", {
  title: "New Order Available",
  body: "Check for new orders"
});
```

## Step 7: Testing

### Test Push Notifications:

1. Use Firebase Console to send test messages
2. Use the notification API endpoints
3. Monitor logs for delivery status

### Test Endpoints:

```bash
# Update FCM token
POST /api/v1/notifications/fcm-token
{
  "fcmToken": "your-fcm-token"
}

# Get notifications
GET /api/v1/notifications

# Mark as read
PUT /api/v1/notifications/:id/read
```

## Step 8: Production Considerations

1. **Security**: Keep service account keys secure
2. **Rate Limiting**: Firebase has rate limits (1M messages/day for free tier)
3. **Monitoring**: Set up Firebase Analytics for delivery tracking
4. **Error Handling**: Implement proper error handling for failed deliveries
5. **Testing**: Test on real devices, not just simulators

## Troubleshooting

### Common Issues:

1. **Invalid FCM Token**: Tokens expire, always refresh them
2. **Permission Denied**: Check Firebase project permissions
3. **Delivery Failures**: Check device connectivity and app state
4. **Rate Limiting**: Monitor Firebase quotas

### Debug Steps:

1. Check Firebase Console for delivery reports
2. Monitor backend logs for errors
3. Verify environment variables are set correctly
4. Test with Firebase Console test messages

## Additional Resources

- [Firebase Cloud Messaging Documentation](https://firebase.google.com/docs/cloud-messaging)
- [Firebase Admin SDK Documentation](https://firebase.google.com/docs/admin/setup)
- [FCM Best Practices](https://firebase.google.com/docs/cloud-messaging/concept-options)

## Support

If you encounter issues:

1. Check Firebase Console for error messages
2. Review backend logs
3. Verify configuration settings
4. Test with minimal payload first 