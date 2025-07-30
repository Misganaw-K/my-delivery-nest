import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm"
import { User } from "../../user/entities/user.entity"
import { Order } from "../../order/entities/order.entity"
import { Driver } from "../../driver/entities/driver.entity"

export enum NotificationType {
  NEW_ORDER = "NEW_ORDER",
  ORDER_STATUS_UPDATE = "ORDER_STATUS_UPDATE",
  DRIVER_ASSIGNED = "DRIVER_ASSIGNED",
  ORDER_COMPLETED = "ORDER_COMPLETED",
  ORDER_CANCELLED = "ORDER_CANCELLED",
  PAYMENT_RECEIVED = "PAYMENT_RECEIVED",
  PROMO_CODE = "PROMO_CODE",
  SYSTEM_ANNOUNCEMENT = "SYSTEM_ANNOUNCEMENT",
  DRIVER_AVAILABLE = "DRIVER_AVAILABLE",
  DRIVER_OFFLINE = "DRIVER_OFFLINE",
  RATING_RECEIVED = "RATING_RECEIVED",
  EARNING_UPDATE = "EARNING_UPDATE",
}

export enum NotificationStatus {
  UNREAD = "UNREAD",
  READ = "READ",
  ARCHIVED = "ARCHIVED",
}

@Entity("notifications")
@Index(["userId", "status"])
@Index(["userId", "createdAt"])
@Index(["type", "status"])
export class Notification {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column()
  userId: string

  @Column({
    type: "enum",
    enum: NotificationType,
  })
  type: NotificationType

  @Column()
  title: string

  @Column("text")
  message: string

  @Column({
    type: "enum",
    enum: NotificationStatus,
    default: NotificationStatus.UNREAD,
  })
  status: NotificationStatus

  @Column("jsonb", { nullable: true })
  data: Record<string, any>

  @Column({ nullable: true })
  orderId: string

  @Column({ nullable: true })
  driverId: string

  @Column({ nullable: true })
  imageUrl: string

  @Column({ nullable: true })
  actionUrl: string

  @Column({ default: false })
  isPushSent: boolean

  @Column({ type: "timestamp", nullable: true })
  readAt: Date

  @Column({ type: "timestamp", nullable: true })
  archivedAt: Date

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date

  // Relations
  @ManyToOne(() => User)
  @JoinColumn({ name: "userId" })
  user: User

  @ManyToOne(() => Order, { nullable: true })
  @JoinColumn({ name: "orderId" })
  order: Order

  @ManyToOne(() => Driver, { nullable: true })
  @JoinColumn({ name: "driverId" })
  driver: Driver
} 