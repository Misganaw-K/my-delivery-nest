import { Injectable, Logger } from "@nestjs/common"
import { OnEvent } from "@nestjs/event-emitter"
import { InjectRepository } from "@nestjs/typeorm"
import { Repository } from "typeorm"
import { Notification, NotificationType } from "../entities/notification.entity"
import { NotificationService } from "../notification.service"
import {
  NewOrderEvent,
  OrderStatusUpdateEvent,
  DriverAssignedEvent,
  OrderCompletedEvent,
  OrderCancelledEvent,
  PaymentReceivedEvent,
  PromoCodeEvent,
  DriverStatusChangeEvent,
  RatingReceivedEvent,
  EarningUpdateEvent,
  SystemAnnouncementEvent,
} from "../events/notification.events"

@Injectable()
export class NotificationHandlers {
  private readonly logger = new Logger(NotificationHandlers.name)

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    private readonly notificationService: NotificationService
  ) {}

  private async sendUserNotification(params: {
    userId: string
    type: NotificationType
    title: string
    message: string
    orderId?: string
    driverId?: string
    data?: Record<string, any>
  }) {
    await this.notificationService.createNotification(params)
  }

  private formatOrderId(orderId: string): string {
    return `#${orderId.slice(-6)}`
  }

  @OnEvent("order.created")
  async handleNewOrder(event: NewOrderEvent) {
    try {
      await this.notificationService.notifyAvailableDrivers({
        type: NotificationType.NEW_ORDER,
        title: "New Order Available",
        message: `New delivery order from ${event.pickupAddress} - $${event.amount}`,
        orderId: event.orderId,
        data: {
          orderId: event.orderId,
          pickupAddress: event.pickupAddress,
          amount: event.amount,
          estimatedDistance: event.estimatedDistance,
        },
      })
      this.logger.log(`New order notification sent for order ${event.orderId}`)
    } catch (error) {
      this.logger.error(`Failed to handle new order notification: ${error.message}`)
    }
  }

  @OnEvent("order.status.updated")
  async handleOrderStatusUpdate(event: OrderStatusUpdateEvent) {
    try {
      const formattedId = this.formatOrderId(event.orderId)

      await this.sendUserNotification({
        userId: event.customerId,
        type: NotificationType.ORDER_STATUS_UPDATE,
        title: "Order Status Update",
        message: `Your order ${formattedId} is now ${event.status}`,
        orderId: event.orderId,
        data: {
          orderId: event.orderId,
          status: event.status,
          previousStatus: event.previousStatus,
        },
      })

      if (event.driverId) {
        await this.sendUserNotification({
          userId: event.driverId,
          type: NotificationType.ORDER_STATUS_UPDATE,
          title: "Order Status Update",
          message: `Order ${formattedId} is now ${event.status}`,
          orderId: event.orderId,
          data: {
            orderId: event.orderId,
            status: event.status,
            previousStatus: event.previousStatus,
          },
        })
      }

      this.logger.log(`Order status update notification sent for order ${event.orderId}`)
    } catch (error) {
      this.logger.error(`Failed to handle order status update notification: ${error.message}`)
    }
  }

  @OnEvent("driver.assigned")
  async handleDriverAssigned(event: DriverAssignedEvent) {
    try {
      const formattedId = this.formatOrderId(event.orderId)

      await this.sendUserNotification({
        userId: event.customerId,
        type: NotificationType.DRIVER_ASSIGNED,
        title: "Driver Assigned",
        message: `${event.driverName} has been assigned to your order ${formattedId}`,
        orderId: event.orderId,
        driverId: event.driverId,
        data: {
          orderId: event.orderId,
          driverId: event.driverId,
          driverName: event.driverName,
        },
      })

      this.logger.log(`Driver assigned notification sent for order ${event.orderId}`)
    } catch (error) {
      this.logger.error(`Failed to handle driver assigned notification: ${error.message}`)
    }
  }

  @OnEvent("order.completed")
  async handleOrderCompleted(event: OrderCompletedEvent) {
    try {
      const formattedId = this.formatOrderId(event.orderId)

      await this.sendUserNotification({
        userId: event.customerId,
        type: NotificationType.ORDER_COMPLETED,
        title: "Order Completed",
        message: `Your order ${formattedId} has been completed successfully`,
        orderId: event.orderId,
        data: {
          orderId: event.orderId,
          amount: event.amount,
        },
      })

      await this.sendUserNotification({
        userId: event.driverId,
        type: NotificationType.ORDER_COMPLETED,
        title: "Order Completed",
        message: `Order ${formattedId} completed. You earned $${event.amount}`,
        orderId: event.orderId,
        data: {
          orderId: event.orderId,
          amount: event.amount,
        },
      })

      this.logger.log(`Order completed notification sent for order ${event.orderId}`)
    } catch (error) {
      this.logger.error(`Failed to handle order completed notification: ${error.message}`)
    }
  }

  @OnEvent("order.cancelled")
  async handleOrderCancelled(event: OrderCancelledEvent) {
    try {
      const formattedId = this.formatOrderId(event.orderId)

      await this.sendUserNotification({
        userId: event.customerId,
        type: NotificationType.ORDER_CANCELLED,
        title: "Order Cancelled",
        message: `Your order ${formattedId} has been cancelled`,
        orderId: event.orderId,
        data: {
          orderId: event.orderId,
          reason: event.reason,
        },
      })

      if (event.driverId) {
        await this.sendUserNotification({
          userId: event.driverId,
          type: NotificationType.ORDER_CANCELLED,
          title: "Order Cancelled",
          message: `Order ${formattedId} has been cancelled`,
          orderId: event.orderId,
          data: {
            orderId: event.orderId,
            reason: event.reason,
          },
        })
      }

      this.logger.log(`Order cancelled notification sent for order ${event.orderId}`)
    } catch (error) {
      this.logger.error(`Failed to handle order cancelled notification: ${error.message}`)
    }
  }

  @OnEvent("payment.received")
  async handlePaymentReceived(event: PaymentReceivedEvent) {
    try {
      const formattedId = this.formatOrderId(event.orderId)

      await this.sendUserNotification({
        userId: event.driverId,
        type: NotificationType.PAYMENT_RECEIVED,
        title: "Payment Received",
        message: `Payment of $${event.amount} received for order ${formattedId}`,
        orderId: event.orderId,
        data: {
          orderId: event.orderId,
          amount: event.amount,
          paymentMethod: event.paymentMethod,
        },
      })

      this.logger.log(`Payment received notification sent for order ${event.orderId}`)
    } catch (error) {
      this.logger.error(`Failed to handle payment received notification: ${error.message}`)
    }
  }

  @OnEvent("promo.code.generated")
  async handlePromoCode(event: PromoCodeEvent) {
    try {
      await this.sendUserNotification({
        userId: event.userId,
        type: NotificationType.PROMO_CODE,
        title: "New Promo Code!",
        message: `You've earned a new promo code: ${event.promoCode} (${event.discount}% off)`,
        data: {
          promoCode: event.promoCode,
          discount: event.discount,
        },
      })

      this.logger.log(`Promo code notification sent for user ${event.userId}`)
    } catch (error) {
      this.logger.error(`Failed to handle promo code notification: ${error.message}`)
    }
  }

  @OnEvent("driver.status.changed")
  async handleDriverStatusChange(event: DriverStatusChangeEvent) {
    try {
      const status = event.isOnline ? "online" : "offline"
      const availability = event.isAvailable ? "available" : "unavailable"

      await this.sendUserNotification({
        userId: event.driverId,
        type: event.isOnline ? NotificationType.DRIVER_AVAILABLE : NotificationType.DRIVER_OFFLINE,
        title: `Driver ${status.charAt(0).toUpperCase() + status.slice(1)}`,
        message: `You are now ${status} and ${availability} for orders`,
        data: {
          isOnline: event.isOnline,
          isAvailable: event.isAvailable,
        },
      })

      this.logger.log(`Driver status change notification sent for driver ${event.driverId}`)
    } catch (error) {
      this.logger.error(`Failed to handle driver status change notification: ${error.message}`)
    }
  }

  @OnEvent("rating.received")
  async handleRatingReceived(event: RatingReceivedEvent) {
    try {
      const formattedId = this.formatOrderId(event.orderId)

      await this.sendUserNotification({
        userId: event.driverId,
        type: NotificationType.RATING_RECEIVED,
        title: "New Rating Received",
        message: `You received a ${event.rating}-star rating for order ${formattedId}`,
        orderId: event.orderId,
        data: {
          orderId: event.orderId,
          rating: event.rating,
          feedback: event.feedback,
        },
      })

      this.logger.log(`Rating received notification sent for driver ${event.driverId}`)
    } catch (error) {
      this.logger.error(`Failed to handle rating received notification: ${error.message}`)
    }
  }

  @OnEvent("earning.updated")
  async handleEarningUpdate(event: EarningUpdateEvent) {
    try {
      const typeText =
        event.type === "EARNED"
          ? "earned"
          : event.type === "WITHDRAWN"
          ? "withdrawn"
          : "received as bonus"

      await this.sendUserNotification({
        userId: event.driverId,
        type: NotificationType.EARNING_UPDATE,
        title: "Earning Update",
        message: `You have ${typeText} $${event.amount}`,
        data: {
          amount: event.amount,
          type: event.type,
        },
      })

      this.logger.log(`Earning update notification sent for driver ${event.driverId}`)
    } catch (error) {
      this.logger.error(`Failed to handle earning update notification: ${error.message}`)
    }
  }

  @OnEvent("system.announcement")
  async handleSystemAnnouncement(event: SystemAnnouncementEvent) {
    try {
      await this.notificationService.sendSystemAnnouncement({
        title: event.title,
        message: event.message,
        targetUsers: event.targetUsers,
        targetRoles: event.targetRoles,
      })

      this.logger.log(`System announcement sent: ${event.title}`)
    } catch (error) {
      this.logger.error(`Failed to handle system announcement: ${error.message}`)
    }
  }
}
