import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Driver } from '../../driver/entities/driver.entity';
import { Order } from '../../order/entities/order.entity';
import { DeliveryStatus } from '../../../common/enums/delivery-status.enum';

@Entity('deliveries')
export class Delivery {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  orderId: string;

  @Column()
  driverId: string;

  @Column({
    type: 'enum',
    enum: DeliveryStatus,
    default: DeliveryStatus.PENDING
  })
  status: DeliveryStatus;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  driverEarnings: number;

  @Column({ type: 'jsonb', nullable: true })
  destinationProgress: any;

  @Column({ default: false })
  isReturnTrip: boolean;

  @Column({ type: 'int', nullable: true })
  destinationIndex: number;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  pickupLatitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  pickupLongitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  dropoffLatitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  dropoffLongitude: number;

  @Column({ type: 'timestamp', nullable: true })
  acceptedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  pickedUpAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  deliveredAt: Date;

  @Column({ default: false })
  isCompleted: boolean;

  @Column({ type: 'timestamp', nullable: true })
  pickupTime: Date;

  @Column({ type: 'timestamp', nullable: true })
  dropoffTime: Date;

  @Column({ nullable: true })
  cancellationReason: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Order)
  @JoinColumn({ name: 'orderId' })
  order: Order;

  @ManyToOne(() => Driver)
  @JoinColumn({ name: 'driverId' })
  driver: Driver;
}
