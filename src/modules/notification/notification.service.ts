import { Injectable, Inject, Logger } from "@nestjs/common"
import { ConfigService } from "@nestjs/config"
import { InjectRepository } from "@nestjs/typeorm"
import { Repository } from "typeorm"
import { Notification } from "./entities/notification.entity"
import { NotificationStatus, NotificationType } from "./entities/notification.entity"
import { CreateNotificationDto } from "./dto/create-notification.dto"
import { UpdateNotificationDto } from "./dto/update-notification.dto"
import * as admin from "firebase-admin"
import * as fs from 'fs'
import * as path from 'path'
interface PushNotification {
  title: string
  body: string
  data?: Record<string, any>
}

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name)

  constructor(
    @Inject(ConfigService)
    private readonly configService: ConfigService,

    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
  ) {
    this.initFirebase()
  }

  private initFirebase() {
    if (!admin.apps.length) {
      // Resolve the absolute path to the JSON file
      const serviceAccountPath = path.resolve(__dirname, '../../../src/firebase_service_account.json')

  
      // Read the file synchronously and parse JSON
      const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'))
  
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      })
  
      this.logger.log('Firebase Admin initialized')
    }
  }
  

  async sendPushNotification(fcmToken: string, notification: PushNotification) {
    const message = {
      notification: {
        title: notification.title,
        body: notification.body,
      },
      data: notification.data || {},
      token: fcmToken,
    }

    try {
      const response = await admin.messaging().send(message)
      this.logger.log(`Push sent to ${fcmToken}: ${response}`)
      return response
    } catch (error) {
      this.logger.error(`FCM error: ${error.message}`, error.stack)
      throw error
    }
  }

  async createNotification(dto: CreateNotificationDto): Promise<Notification> {
    const notification = this.notificationRepo.create(dto)
    return this.notificationRepo.save(notification)
  }

  async getUserNotifications(userId: string, page = 1, limit = 20, status?: NotificationStatus) {
    const [notifications, total] = await this.notificationRepo.findAndCount({
      where: {
        userId,
        ...(status && { status }),
      },
      order: { createdAt: "DESC" },
      skip: (page - 1) * limit,
      take: limit,
    })

    return { notifications, total }
  }

  async getUnreadCount(userId: string): Promise<number> {
    return await this.notificationRepo.count({
      where: { userId, status: NotificationStatus.UNREAD },
    })
  }

  async updateNotification(id: string, userId: string, dto: UpdateNotificationDto): Promise<Notification> {
    const notification = await this.notificationRepo.findOneBy({ id, userId })
    if (!notification) throw new Error("Notification not found")

    Object.assign(notification, dto)
    return await this.notificationRepo.save(notification)
  }

  async markAsRead(id: string, userId: string): Promise<Notification> {
    return this.updateNotification(id, userId, { status: NotificationStatus.READ })
  }

  async markAsArchived(id: string, userId: string): Promise<Notification> {
    return this.updateNotification(id, userId, { status: NotificationStatus.ARCHIVED })
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.notificationRepo.update(
      { userId, status: NotificationStatus.UNREAD },
      { status: NotificationStatus.READ },
    )
  }

  async deleteNotification(id: string, userId: string): Promise<void> {
    await this.notificationRepo.delete({ id, userId })
  }

  async updateFcmToken(userId: string, fcmToken: string): Promise<void> {
    // You should ideally persist this in your User entity or a dedicated table
    this.logger.log(`Updated FCM token for ${userId}: ${fcmToken}`)
  }

  async updateNotificationPreferences(userId: string, preferences: any): Promise<void> {
    // Persist preferences in the user profile (not implemented here)
    this.logger.log(`Updated preferences for ${userId}: ${JSON.stringify(preferences)}`)
  }

  // Custom Notification Types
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

  async sendSystemAnnouncement({
    title,
    message,
    targetUsers = [],
    targetRoles = [],
  }: {
    title: string
    message: string
    targetUsers?: string[]
    targetRoles?: string[]
  }) {
    // 1. Notify explicit target users
    for (const userId of targetUsers) {
      await this.createNotification({
        userId,
        title,
        message,
        type: NotificationType.SYSTEM_ANNOUNCEMENT,
        data: {},
      })
  
      // Ideally, fetch user's FCM token from DB
      const userFcmToken = "FAKE_USER_FCM_TOKEN" // Replace with real lookup
      if (userFcmToken) {
        await this.sendPushNotification(userFcmToken, {
          title,
          body: message,
          data: { type: NotificationType.SYSTEM_ANNOUNCEMENT },
        })
      }
    }
  
    // 2. Stubbed role-based broadcasting
    if (targetRoles.length > 0) {
      const fakeUsersByRole = [
        { id: "role_user_1", fcmToken: "token_1" },
        { id: "role_user_2", fcmToken: "token_2" },
      ]
      for (const user of fakeUsersByRole) {
        await this.createNotification({
          userId: user.id,
          title,
          message,
          type: NotificationType.SYSTEM_ANNOUNCEMENT,
          data: {},
        })
        if (user.fcmToken) {
          await this.sendPushNotification(user.fcmToken, {
            title,
            body: message,
            data: { type: NotificationType.SYSTEM_ANNOUNCEMENT },
          })
        }
      }
    }
  }
  
  async notifyAvailableDrivers(payload: {
    title: string
    message: string
    type: NotificationType
    orderId: string
    data?: any
  }) {
    const availableDrivers = [
      { id: "driver1", fcmToken: "driver_token_1" },
    ]

    for (const driver of availableDrivers) {
      await this.createNotification({
        userId: driver.id,
        type: payload.type,
        title: payload.title,
        message: payload.message,
        data: payload.data || {},
      })

      if (driver.fcmToken) {
        await this.sendPushNotification(driver.fcmToken, {
          title: payload.title,
          body: payload.message,
          data: {
            ...payload.data,
            type: payload.type,
          },
        })
      }
    }
  }

  async sendSms(phone: string, message: string, otp?: string) {
    if (!otp) {
      otp = Math.floor(100000 + Math.random() * 900000).toString()
    }
    this.logger.log(`📱 SMS to ${phone}: ${message} (OTP: ${otp})`)
    return otp
  }
}
