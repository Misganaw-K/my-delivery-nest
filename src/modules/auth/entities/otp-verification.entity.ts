import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from "typeorm"
import { OtpType } from "../services/otp.service"

@Entity("otp_verifications")
export class OtpVerification {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column()
  phoneNumber: string

  @Column()
  otp: string

  @Column({
    type: 'enum',
    enum: OtpType,
    default: OtpType.LOGIN
  })
  type: OtpType

  @Column()
  expiresAt: Date

  @Column({ default: false })
  isUsed: boolean

  @Column({ default: 0 })
  attempts: number

  @CreateDateColumn()
  createdAt: Date
}
