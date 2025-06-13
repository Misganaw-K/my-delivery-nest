import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('delivery_settings')
export class DeliverySetting {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.00 })
  baseFee: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.00 })
  perKilometerRate: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.00 })
  extendedDistanceRate: number;

  @Column({ nullable: true })
  zoneUpTo: number;

  @Column({ nullable: true })
  zoneBeyond: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.00 })
  serviceFee: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.00 })
  priorityDeliveryPercentage: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.00 })
  heavyPackageFee: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
} 