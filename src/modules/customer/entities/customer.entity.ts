import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from "typeorm"
import { Order } from "../../order/entities/order.entity"

@Entity("customers")
export class Customer {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column({ unique: true })
  phoneNumber: string

  @Column()
  fullName: string

  @Column({ nullable: true })
  email: string

  @Column({ default: false })
  isPhoneVerified: boolean

  @Column({ default: false })
  isProfileComplete: boolean

  @Column({ default: true })
  isActive: boolean

  @Column({ nullable: true })
  profileImage: string

  @Column({ nullable: true })
  address: string

  @Column("decimal", { precision: 10, scale: 8, nullable: true })
  latitude: number

  @Column("decimal", { precision: 11, scale: 8, nullable: true })
  longitude: number

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date

  // Relations
  @OneToMany(
    () => Order,
    (order) => order.customer,
  )
  orders: Order[]
} 