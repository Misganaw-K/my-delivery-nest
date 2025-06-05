import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from "typeorm"

@Entity("promo_codes")
export class PromoCode {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column({ unique: true })
  code: string

  @Column("text", { nullable: true })
  description: string

  @Column("decimal", { precision: 5, scale: 2 })
  discountPercentage: number

  @Column("decimal", { precision: 10, scale: 2, nullable: true })
  maxDiscountAmount: number

  @Column("decimal", { precision: 10, scale: 2, nullable: true })
  minOrderAmount: number

  @Column({ default: 0 })
  usageCount: number

  @Column({ nullable: true })
  maxUsage: number

  @Column()
  validFrom: Date

  @Column()
  validUntil: Date

  @Column({ default: true })
  isActive: boolean

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date
}
