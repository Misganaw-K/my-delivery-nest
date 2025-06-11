import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from "typeorm"
import { Driver } from "../../driver/entities/driver.entity"
import { VehicleType } from "../../../common/enums/vehicle-type.enum"
import { VehicleStatus } from "../../../common/enums/vehicle-status.enum"
import { VehicleDocument } from "./vehicle-document.entity"

@Entity("vehicles")
export class Vehicle {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column()
  make: string

  @Column()
  model: string

  @Column()
  year: number

  @Column()
  licensePlate: string

  @Column()
  color: string

  @Column({
    type: 'enum',
    enum: VehicleType,
    default: VehicleType.SEDAN
  })
  vehicleType: VehicleType

  @Column({ nullable: true })
  driverId: string

  @Column({ nullable: true })
  assignmentStartDate: Date

  @Column({ nullable: true })
  assignmentEndDate: Date

  @Column({ default: false })
  isPrimaryVehicle: boolean

  @Column({
    type: 'enum',
    enum: VehicleStatus,
    default: VehicleStatus.PENDING
  })
  status: VehicleStatus

  @Column({ nullable: true })
  rejectionReason: string

  @Column({ nullable: true })
  suspensionReason: string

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

  @OneToMany(() => VehicleDocument, document => document.vehicle)
  documents: VehicleDocument[]
}
