import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from "typeorm"
import { Order } from "../../order/entities/order.entity"
import { DriverRating } from "../../driver-rating/entities/driver-rating.entity"
import { Gender } from "../../../common/enums/gender.enum"
import { SavedAddress } from "./saved-address.entity"

@Entity("customers")
export class Customer {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column({ unique: true })
  phoneNumber: string

  @Column({nullable:true})
  fullName: string

  @Column({ nullable: true })
  email: string

  @Column({ type: 'enum', enum: Gender, nullable: true })
  gender: Gender

  @Column({ type: 'date', nullable: true })
  dateOfBirth: Date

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

  @OneToMany(() => SavedAddress, address => address.customer)
  savedAddresses: SavedAddress[]

  @OneToMany(() => DriverRating, rating => rating.customer)
  ratings: DriverRating[]
} 