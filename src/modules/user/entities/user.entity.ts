import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from "typeorm"
import { UserRole } from "../../../common/enums/user-role.enum"

@Entity("users")
export class User {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column({ nullable: true })
  password: string

  @Column({ nullable: true })
  email: string

  @Column({ unique: true, nullable: true })
  phoneNumber: string

  @Column({ nullable: true })
  fullName: string

  @Column({
    type: "enum",
    enum: UserRole,
    default: UserRole.CUSTOMER,
  })
  role: UserRole

  @Column({ default: false })
  isPhoneVerified: boolean

  @Column({ default: false })
  isEmailVerified: boolean

  @Column({ default: true })
  isActive: boolean

  @Column({ nullable: true })
  profileImage: string

  @Column({ nullable: true })
  address?: string

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date
}
