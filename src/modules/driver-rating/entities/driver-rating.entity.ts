import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';

@Entity('driver_ratings')
export class DriverRating {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  driverId: string;

  @Column()
  customerId: string;

  @Column()
  orderId: string;

  @Column({ type: 'int' })
  rating: number;

  @Column({ nullable: true })
  feedback?: string;

  @CreateDateColumn()
  createdAt: Date;

  // Relations - using string-based relations to avoid circular imports
  @ManyToOne('Driver', 'ratings')
  @JoinColumn({ name: 'driverId' })
  driver: any;

  @ManyToOne('Customer', 'ratings')
  @JoinColumn({ name: 'customerId' })
  customer: any;

  @ManyToOne('Order', 'ratings')
  @JoinColumn({ name: 'orderId' })
  order: any;
} 