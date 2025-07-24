import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../user/entities/user.entity';
import { Vehicle } from '../../vehicle/entities/vehicle.entity';
import { DriverRating } from '../../driver-rating/entities/driver-rating.entity';
import { DriverStatus } from '../../../common/enums/driver-status.enum';
import { VehicleAssignmentStatus } from '../../../common/enums/vehicle-assignment-status.enum';

@Entity('drivers')
export class Driver {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  userId: string;

  @Column()
  fullName: string;

  @Column()
  phoneNumber: string;

  @Column({ type: 'date' })
  dateOfBirth?: Date;

  @Column({ type: 'double precision', nullable: true })
  latitude?: number;

  @Column({ type: 'double precision', nullable: true })
  longitude?: number;

  @Column({ nullable: true })
  address?: string;

  @Column({ nullable: true })
  emergencyContactName?: string;

  @Column({ nullable: true })
  emergencyContactPhoneNumber?: string;

  @Column({ nullable: true })
  driverPhoto?: string;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: false })
  isPhoneVerified: boolean;

  @Column({ default: false })
  isProfileComplete: boolean;

  @Column({
    type: 'enum',
    enum: DriverStatus,
    default: DriverStatus.PENDING
  })
  approvalStatus: DriverStatus;

  @Column({
    type: 'enum',
    enum: VehicleAssignmentStatus,
    default: VehicleAssignmentStatus.PENDING
  })
  vehicleAssignmentStatus: VehicleAssignmentStatus;

  // Driver availability and online status
  @Column({ default: false })
  isOnline: boolean;

  @Column({ default: false })
  isAvailable: boolean;

  @Column({ type: 'timestamp', nullable: true })
  lastOnlineAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastLocationUpdate: Date;

  // Rating fields
  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  averageRating: number;

  @Column({ type: 'int', default: 0 })
  totalRatings: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  balance: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @OneToMany(() => Vehicle, vehicle => vehicle.driver)
  vehicles: Vehicle[];

  @OneToMany(() => DriverRating, rating => rating.driver)
  ratings: DriverRating[];
} 