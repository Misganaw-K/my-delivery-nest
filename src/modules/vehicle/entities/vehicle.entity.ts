import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm"
import { Driver } from "../../driver/entities/driver.entity"
import { VehicleStatus } from "../../../common/enums/vehicle-status.enum"

@Entity("vehicles")
export class Vehicle {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column()
  driverId: string

  @Column()
  vehicleType: string // car, motorcycle, bicycle, etc.

  @Column()
  brand: string

  @Column()
  model: string

  @Column()
  year: number

  @Column()
  licensePlate: string

  @Column()
  color: string

  @Column({ nullable: true })
  vehicleImage: string

  @Column({ nullable: true })
  registrationDocument: string

  @Column({ nullable: true })
  insuranceDocument: string

  @Column({
    type: "enum",
    enum: VehicleStatus,
    default: VehicleStatus.PENDING,
  })
  status: VehicleStatus

  @Column({ nullable: true })
  rejectionReason: string

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date

  // Relations
  @ManyToOne(
    () => Driver,
    (driver) => driver.vehicles,
  )
  @JoinColumn({ name: "driverId" })
  driver: Driver
}
