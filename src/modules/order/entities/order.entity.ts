import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToOne,
  OneToMany,
} from "typeorm"
import { Customer } from "../../customer/entities/customer.entity"
import { Driver } from "../../driver/entities/driver.entity"
import { Delivery } from "../../delivery/entities/delivery.entity"
import { DriverRating } from "../../driver-rating/entities/driver-rating.entity"
import { OrderStatus } from "../../../common/enums/order-status.enum"
import { DeliveryType } from "../../../common/enums/delivery-type.enum"
import { ItemType } from "../../../common/enums/item-type.enum"
import { TripType } from "../../../common/enums/trip-type.enum"
import { PaymentType } from "../../../common/enums/payment-type.enum"
import { ItemDto } from '../dto/item.dto'

@Entity("orders")
export class Order {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column()
  customerId: string

  @Column({ nullable: true })
  driverId: string

  @Column({
    type: "enum",
    enum: OrderStatus,
    default: OrderStatus.PENDING,
  })
  status: OrderStatus

  @Column({
    type: "enum",
    enum: DeliveryType,
    default: DeliveryType.STANDARD,
  })
  deliveryType: DeliveryType

  @Column({
    type: "enum",
    enum: ItemType,
    default: ItemType.PACKAGE,
  })
  itemType: ItemType

  @Column({
    type: "enum",
    enum: PaymentType,
    default: PaymentType.CASH_ON_DELIVERY,
  })
  paymentType: PaymentType

  @Column({ nullable: true })
  paymentReference: string

  @Column({ nullable: true })
  transactionId: string

  @Column({ nullable: true })
  paymentNotes: string

  // Sender information
  @Column({ nullable: true })
  senderName: string

  @Column({ nullable: true })
  senderPhone: string

  @Column({ nullable: true })
  senderEmail: string

  @Column({ nullable: true })
  senderAddress: string

  // Receiver information
  @Column({ nullable: true })
  receiverEmail: string

  @Column({ nullable: true })
  receiverNotes: string

  @Column({ default: false })
  isOrderForOthers: boolean

  @Column({ default: false })
  isDriverInitiated: boolean

  @Column("decimal", { precision: 10, scale: 2 })
  amount: number

  @Column("decimal", { precision: 10, scale: 2 })
  finalAmount: number

  @Column("decimal", { precision: 10, scale: 2, nullable: true })
  discount: number

  @Column("decimal", { precision: 10, scale: 7 })
  pickupLatitude: number

  @Column("decimal", { precision: 10, scale: 7 })
  pickupLongitude: number

  @Column("decimal", { precision: 10, scale: 7 })
  deliveryLatitude: number

  @Column("decimal", { precision: 10, scale: 7 })
  deliveryLongitude: number

  @Column()
  pickupAddress: string

  @Column()
  deliveryAddress: string

  @Column({ nullable: true })
  pickupInstructions: string

  @Column({ nullable: true })
  deliveryInstructions: string

  @Column({ nullable: true })
  promoCode: string

  @Column("decimal", { precision: 10, scale: 2 })
  estimatedDistance: number

  @Column()
  estimatedDuration: number

  @Column("jsonb", { nullable: true })
  destinations: {
    address: string;
    latitude?: number;
    longitude?: number;
    description?: string;
    recipientFullName: string;
    recipientPhoneNumber: string;
    recipientEmail?: string;
    status?: string;
    itemCode?: string;
    items?: any[];
    deliveryStatus?: string;
  }[]

  @Column({
    type: "enum",
    enum: TripType,
    nullable: true
  })
  tripType: TripType

  @Column({ nullable: true })
  scheduledTime: Date

  // Rating and feedback fields
  @Column({ type: 'int', nullable: true })
  customerRating: number

  @Column({ nullable: true })
  customerFeedback: string

  @Column({ type: 'timestamp', nullable: true })
  ratedAt: Date

  @Column({ type: 'timestamp', nullable: true })
  completedAt: Date

  // Cancellation fields
  @Column({ nullable: true })
  cancellationReason: string

  @Column({ type: 'timestamp', nullable: true })
  cancelledAt: Date

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date

  @Column('jsonb', { nullable: true })
  items: ItemDto[]

  @Column('jsonb', { nullable: true })
  deliveryStatuses?: Array<{
    destinationOrder: number;
    status: string; // e.g., 'PENDING', 'IN_TRANSIT', 'DELIVERED'
    deliveredAt?: Date;
  }>

  // Relations
  @ManyToOne(() => Customer, (customer) => customer.orders)
  @JoinColumn({ name: "customerId" })
  customer: Customer

  @ManyToOne(() => Driver)
  @JoinColumn({ name: "driverId" })
  driver: Driver

  @OneToMany(
    () => Delivery,
    (delivery) => delivery.order,
  )
  deliveries: Delivery[]

  @OneToMany(() => DriverRating, rating => rating.order)
  ratings: DriverRating[]
}
