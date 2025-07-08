import { Injectable, Inject } from "@nestjs/common"
import { ConfigService } from "@nestjs/config"

interface PushNotification {
  title: string
  body: string
  data?: Record<string, any>
}

@Injectable()
export class NotificationService {
  constructor(
    @Inject(ConfigService)
    private readonly configService: ConfigService
  ) {}

  async sendPushNotification(fcmToken: string, notification: PushNotification) {
    // Implement FCM push notification logic here
    // Example with Firebase Admin SDK:

    console.log(`Sending push notification to ${fcmToken}:`, notification)

    // const message = {
    //   notification: {
    //     title: notification.title,
    //     body: notification.body,
    //   },
    //   data: notification.data || {},
    //   token: fcmToken,
    // };

    // try {
    //   const response = await admin.messaging().send(message);
    //   console.log('Successfully sent message:', response);
    //   return response;
    // } catch (error) {
    //   console.log('Error sending message:', error);
    //   throw error;
    // }
  }

  async sendOrderStatusNotification(fcmToken: string, orderId: string, status: string) {
    const notification: PushNotification = {
      title: "Order Status Update",
      body: `Your order #${orderId.slice(-6)} is now ${status}`,
      data: {
        orderId,
        status,
        type: "order_status",
      },
    }

    return this.sendPushNotification(fcmToken, notification)
  }

  async sendDriverAssignedNotification(fcmToken: string, orderId: string, driverName: string) {
    const notification: PushNotification = {
      title: "Driver Assigned",
      body: `${driverName} has been assigned to your order #${orderId.slice(-6)}`,
      data: {
        orderId,
        driverName,
        type: "driver_assigned",
      },
    }

    return this.sendPushNotification(fcmToken, notification)
  }

  async sendNewOrderNotification(fcmToken: string, orderId: string, pickupAddress: string) {
    const notification: PushNotification = {
      title: "New Order Available",
      body: `New delivery order from ${pickupAddress}`,
      data: {
        orderId,
        pickupAddress,
        type: "new_order",
      },
    }

    return this.sendPushNotification(fcmToken, notification)
  }

  async sendPromoCodeNotification(fcmToken: string, promoCode: string) {
    const notification: PushNotification = {
      title: "New Promo Code!",
      body: `You've earned a new promo code: ${promoCode}`,
      data: {
        promoCode,
        type: "promo_code",
      },
    }

    return this.sendPushNotification(fcmToken, notification)
  }

  async sendSms(phone: string, message: string, otp?: string) {
    // Mock: If OTP is not provided, generate one
    if (!otp) {
      otp = Math.floor(100000 + Math.random() * 900000).toString();
    }
    console.log(`📱 SMS to ${phone}: ${message} (OTP: ${otp})`);
    // For testing, return the OTP
    return otp;
  }
}
