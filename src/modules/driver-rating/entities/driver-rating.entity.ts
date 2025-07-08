import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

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
} 