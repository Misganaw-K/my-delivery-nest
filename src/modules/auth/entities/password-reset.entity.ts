import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from "typeorm"

@Entity("password_resets")
export class PasswordReset {
  @PrimaryGeneratedColumn("uuid")
  id: string

  @Column()
  email: string

  @Column()
  token: string

  @Column()
  expiresAt: Date

  @Column({ default: false })
  isUsed: boolean

  @Column({ default: 0 })
  attempts: number

  @CreateDateColumn()
  createdAt: Date
}
