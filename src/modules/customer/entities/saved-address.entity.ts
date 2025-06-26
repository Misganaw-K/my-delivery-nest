import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from "typeorm";
import { Customer } from "./customer.entity";

@Entity("saved_addresses")
export class SavedAddress {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  customerId: string;

  @ManyToOne(() => Customer, customer => customer.savedAddresses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: "customerId" })
  customer: Customer;

  @Column()
  label: string; // e.g. "Home", "Work", "Other", or custom

  @Column()
  address: string;

  @Column("decimal", { precision: 10, scale: 7, nullable: true })
  latitude: number;

  @Column("decimal", { precision: 10, scale: 7, nullable: true })
  longitude: number;

  @Column({ nullable: true })
  description: string;
} 