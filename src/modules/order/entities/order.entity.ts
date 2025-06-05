import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToOne,
} from "typeorm"
import { Customer } from "../../customer/entities/customer.entity"
import { Delivery } from "../../delivery/entities/delivery.entity"
import { OrderStatus } from "../../../common/enums/order-status.enum"
import { DeliveryType } from "../../../common/enums/delivery-type.enum"

@Entity("orders")
export class Order {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column()
  customerId: string

  @Column()
  pickupAddress: string

  @Column("decimal", { precision: 10, scale: 8 })
  pickupLatitude: number

  @Column("decimal", { precision: 11, scale: 8 })
  pickupLongitude: number

  @Column()
  deliveryAddress: string

  @Column("decimal", { precision: 10, scale: 8 })
  deliveryLatitude: number

  @Column("decimal", { precision: 11, scale: 8 })
  deliveryLongitude: number

  @Column({
    type: "enum",
    enum: DeliveryType,
    default: DeliveryType.STANDARD,
  })
  deliveryType: DeliveryType

  @Column({ nullable: true })
  scheduledDateTime: Date

  @Column("text", { nullable: true })
  description: string

  @Column("decimal", { precision: 10, scale: 2 })
  amount: number

  @Column("decimal", { precision: 10, scale: 2, default: 0 })
  discount: number

  @Column("decimal", { precision: 10, scale: 2 })
  finalAmount: number

  @Column({
    type: "enum",
    enum: OrderStatus,
    default: OrderStatus.PENDING,
  })
  status: OrderStatus

  @Column({ nullable: true })
  promoCodeId: string

  @Column({ nullable: true })
  customerNotes: string

  @Column("decimal", { precision: 5, scale: 2, nullable: true })
  estimatedDistance: number // in km

  @Column({ nullable: true })
  estimatedDuration: number // in minutes

  // Driver Rating Fields
  @Column("decimal", { precision: 2, scale: 1, nullable: true })
  driverRating: number // 1.0 to 5.0

  @Column("text", { nullable: true })
  driverFeedback: string

  @Column({ nullable: true })
  ratedAt: Date

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date

  // Relations
  @ManyToOne(
    () => Customer,
    (customer) => customer.orders,
  )
  @JoinColumn({ name: "customerId" })
  customer: Customer

  @OneToOne(
    () => Delivery,
    (delivery) => delivery.order,
  )
  delivery: Delivery
}
