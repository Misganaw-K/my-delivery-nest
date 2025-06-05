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
import { Driver } from "../../driver/entities/driver.entity"
import { Order } from "../../order/entities/order.entity"
import { DeliveryStatus } from "../../../common/enums/delivery-status.enum"

@Entity("deliveries")
export class Delivery {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column()
  orderId: string

  @Column({ nullable: true })
  driverId: string

  @Column({
    type: "enum",
    enum: DeliveryStatus,
    default: DeliveryStatus.PENDING
  })
  status: DeliveryStatus

  @Column({ nullable: true })
  acceptedAt: Date

  @Column({ nullable: true })
  pickedUpAt: Date

  @Column({ nullable: true })
  deliveredAt: Date

  @Column("decimal", { precision: 10, scale: 2, nullable: true })
  driverEarnings: number

  @Column("decimal", { precision: 5, scale: 2, nullable: true })
  actualDistance: number // in km

  @Column({ nullable: true })
  actualDuration: number // in minutes

  @Column("decimal", { precision: 10, scale: 8, nullable: true })
  currentLatitude: number

  @Column("decimal", { precision: 11, scale: 8, nullable: true })
  currentLongitude: number

  @Column({ nullable: true })
  deliveryProof: string // image or signature

  @Column("text", { nullable: true })
  deliveryNotes: string

  @Column({ default: false })
  isCompleted: boolean

  // Tracking history stored as JSON
  @Column("jsonb", { nullable: true })
  locationHistory: Array<{
    latitude: number;
    longitude: number;
    timestamp: Date;
  }>

  @Column("jsonb", { nullable: true })
  statusHistory: Array<{
    status: DeliveryStatus;
    timestamp: Date;
    note?: string;
  }>

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date

  // Relations
  @OneToOne(
    () => Order,
    (order) => order.delivery,
  )
  @JoinColumn({ name: "orderId" })
  order: Order

  @ManyToOne(
    () => Driver,
    (driver) => driver.deliveries,
  )
  @JoinColumn({ name: "driverId" })
  driver: Driver
}
