import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToOne, OneToMany, JoinColumn } from "typeorm"
import { User } from "../../user/entities/user.entity"
import { Vehicle } from "../../vehicle/entities/vehicle.entity"
import { Delivery } from "../../delivery/entities/delivery.entity"

@Entity("drivers")
export class Driver {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @OneToOne(() => User)
  @JoinColumn()
  user: User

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

  @Column({ type: 'boolean', default: false })
  isAvailable: boolean

  @Column({ type: 'decimal', precision: 10, scale: 6, nullable: true })
  currentLatitude: number

  @Column({ type: 'decimal', precision: 10, scale: 6, nullable: true })
  currentLongitude: number

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date

  // Relations
  @OneToMany(
    () => Vehicle,
    (vehicle) => vehicle.driver,
  )
  vehicles: Vehicle[]

  @OneToMany(
    () => Delivery,
    (delivery) => delivery.driver,
  )
  deliveries: Delivery[]
} 