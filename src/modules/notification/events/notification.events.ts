import { NotificationType } from "../entities/notification.entity"

export class NewOrderEvent {
  constructor(
    public readonly orderId: string,
    public readonly customerId: string,
    public readonly pickupAddress: string,
    public readonly amount: number,
    public readonly estimatedDistance: number
  ) {}
}

export class OrderStatusUpdateEvent {
  constructor(
    public readonly orderId: string,
    public readonly customerId: string,
    public readonly driverId: string | null,
    public readonly status: string,
    public readonly previousStatus: string
  ) {}
}

export class DriverAssignedEvent {
  constructor(
    public readonly orderId: string,
    public readonly customerId: string,
    public readonly driverId: string,
    public readonly driverName: string
  ) {}
}

export class OrderCompletedEvent {
  constructor(
    public readonly orderId: string,
    public readonly customerId: string,
    public readonly driverId: string,
    public readonly amount: number
  ) {}
}

export class OrderCancelledEvent {
  constructor(
    public readonly orderId: string,
    public readonly customerId: string,
    public readonly driverId: string | null,
    public readonly reason: string
  ) {}
}

export class PaymentReceivedEvent {
  constructor(
    public readonly orderId: string,
    public readonly customerId: string,
    public readonly driverId: string,
    public readonly amount: number,
    public readonly paymentMethod: string
  ) {}
}

export class PromoCodeEvent {
  constructor(
    public readonly userId: string,
    public readonly promoCode: string,
    public readonly discount: number
  ) {}
}

export class DriverStatusChangeEvent {
  constructor(
    public readonly driverId: string,
    public readonly isOnline: boolean,
    public readonly isAvailable: boolean
  ) {}
}

export class RatingReceivedEvent {
  constructor(
    public readonly orderId: string,
    public readonly driverId: string,
    public readonly customerId: string,
    public readonly rating: number,
    public readonly feedback: string
  ) {}
}

export class EarningUpdateEvent {
  constructor(
    public readonly driverId: string,
    public readonly amount: number,
    public readonly type: "EARNED" | "WITHDRAWN" | "BONUS"
  ) {}
}

export class SystemAnnouncementEvent {
  constructor(
    public readonly title: string,
    public readonly message: string,
    public readonly targetUsers?: string[],
    public readonly targetRoles?: string[]
  ) {}
} 