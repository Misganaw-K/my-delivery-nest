import { NotificationType, NotificationStatus } from "../entities/notification.entity"

export class NotificationResponseDto {
  id: string
  userId: string
  type: NotificationType
  title: string
  message: string
  status: NotificationStatus
  data?: Record<string, any>
  orderId?: string
  driverId?: string
  imageUrl?: string
  actionUrl?: string
  isPushSent: boolean
  readAt?: Date
  archivedAt?: Date
  createdAt: Date
  updatedAt: Date
} 