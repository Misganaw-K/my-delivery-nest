import { Injectable, BadRequestException, NotFoundException, Inject } from "@nestjs/common"
import { InjectRepository } from "@nestjs/typeorm"
import { type Repository, LessThan, MoreThan } from "typeorm"
import * as bcrypt from "bcryptjs"
import * as crypto from "crypto"

import { PasswordReset } from "../entities/password-reset.entity"
import { User } from "../../user/entities/user.entity"
import { EmailService } from "./email.service"

@Injectable()
export class PasswordService {
  private readonly passwordResetRepository: Repository<PasswordReset>
  private readonly userRepository: Repository<User>
  private readonly emailService: EmailService
  private readonly SALT_ROUNDS = 10

  constructor(
    @InjectRepository(PasswordReset)
    passwordResetRepository: Repository<PasswordReset>,
    @InjectRepository(User)
    userRepository: Repository<User>,
    @Inject(EmailService)
    emailService: EmailService,
  ) {
    this.passwordResetRepository = passwordResetRepository
    this.userRepository = userRepository
    this.emailService = emailService
  }

  async requestPasswordReset(email: string): Promise<void> {
    // Clean up expired tokens
    await this.passwordResetRepository.delete({
      expiresAt: LessThan(new Date()),
    })

    // Check if user exists
    const user = await this.userRepository.findOne({ where: { email } })
    if (!user) {
      // Don't reveal if email exists or not for security
      return
    }

    // Check for existing valid token
    const existingToken = await this.passwordResetRepository.findOne({
      where: {
        email,
        isUsed: false,
        expiresAt: MoreThan(new Date()),
      },
    })

    if (existingToken && existingToken.attempts >= 3) {
      throw new BadRequestException("Too many password reset attempts. Please try again later.")
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString("hex")
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

    // Save reset token
    const passwordReset = this.passwordResetRepository.create({
      email,
      token: resetToken,
      expiresAt,
    })

    await this.passwordResetRepository.save(passwordReset)

    // Send reset email
    await this.emailService.sendPasswordResetEmail(email, resetToken)
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    // Find valid token
    const passwordReset = await this.passwordResetRepository.findOne({
      where: {
        token,
        isUsed: false,
      },
    })

    if (!passwordReset) {
      // Increment attempts for existing token
      await this.passwordResetRepository.increment({ token, isUsed: false }, "attempts", 1)
      throw new BadRequestException("Invalid or expired reset token")
    }

    if (passwordReset.expiresAt < new Date()) {
      throw new BadRequestException("Reset token has expired")
    }

    // Find user
    const user = await this.userRepository.findOne({ where: { email: passwordReset.email } })
    if (!user) {
      throw new NotFoundException("User not found")
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, this.SALT_ROUNDS)

    // Update user password
    user.password = hashedPassword
    await this.userRepository.save(user)

    // Mark token as used
    passwordReset.isUsed = true
    await this.passwordResetRepository.save(passwordReset)
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await this.userRepository.findOne({ where: { id: userId } })
    if (!user) {
      throw new NotFoundException("User not found")
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password)
    if (!isCurrentPasswordValid) {
      throw new BadRequestException("Current password is incorrect")
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, this.SALT_ROUNDS)

    // Update password
    user.password = hashedNewPassword
    await this.userRepository.save(user)
  }

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.SALT_ROUNDS)
  }

  async comparePassword(plainPassword: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword)
  }
}
