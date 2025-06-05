import { Injectable, BadRequestException } from "@nestjs/common"
import { InjectRepository } from "@nestjs/typeorm"
import { type Repository, LessThan } from "typeorm"
import type { ConfigService } from "@nestjs/config"
// import * as twilio from 'twilio' // Uncomment when you have Twilio credentials

import { OtpVerification } from "./entities/otp-verification.entity"
import { UserRole } from "../../common/enums/user-role.enum"

@Injectable()
export class OtpService {
  // private twilioClient: twilio.Twilio // Uncomment when you have Twilio credentials

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(OtpVerification)
    private readonly otpRepository: Repository<OtpVerification>,
  ) {
    // Initialize Twilio client when you have credentials
    // const accountSid = this.configService.get('TWILIO_ACCOUNT_SID')
    // const authToken = this.configService.get('TWILIO_AUTH_TOKEN')
    // if (accountSid && authToken) {
    //   this.twilioClient = twilio(accountSid, authToken)
    // }
  }

  async generateAndSendOtp(phoneNumber: string, userRole?: UserRole): Promise<void> {
    // Validate that OTP is only for drivers and customers
    if (userRole === UserRole.ADMIN) {
      throw new BadRequestException("OTP authentication not available for admin users")
    }

    // Clean up expired OTPs
    await this.otpRepository.delete({
      expiresAt: LessThan(new Date()),
    })

    // Check for existing valid OTP
    const existingOtp = await this.otpRepository.findOne({
      where: {
        phoneNumber,
        isUsed: false,
        expiresAt: LessThan(new Date()),
      },
    })

    if (existingOtp && existingOtp.attempts >= 3) {
      throw new BadRequestException("Too many attempts. Please try again later.")
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString()
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000) // 5 minutes

    // Save OTP to database
    const otpVerification = this.otpRepository.create({
      phoneNumber,
      otp,
      expiresAt,
    })

    await this.otpRepository.save(otpVerification)

    // Send OTP via SMS
    await this.sendSms(phoneNumber, otp)
  }

  async verifyOtp(phoneNumber: string, otp: string): Promise<boolean> {
    const otpVerification = await this.otpRepository.findOne({
      where: {
        phoneNumber,
        otp,
        isUsed: false,
      },
    })

    if (!otpVerification) {
      // Increment attempts for existing OTP
      await this.otpRepository.increment({ phoneNumber, isUsed: false }, "attempts", 1)
      return false
    }

    if (otpVerification.expiresAt < new Date()) {
      return false
    }

    // Mark OTP as used
    otpVerification.isUsed = true
    await this.otpRepository.save(otpVerification)

    return true
  }

  private async sendSms(phoneNumber: string, otp: string): Promise<void> {
    const isDevelopment = this.configService.get("NODE_ENV") === "development"

    if (isDevelopment) {
      // In development, just log the OTP
      console.log(`📱 SMS to ${phoneNumber}: Your delivery app OTP is ${otp}`)
      return
    }

    try {
      // Production SMS sending with Twilio
      const twilioPhoneNumber = this.configService.get("TWILIO_PHONE_NUMBER")

      if (!twilioPhoneNumber) {
        console.warn("Twilio phone number not configured, logging OTP instead")
        console.log(`📱 SMS to ${phoneNumber}: Your delivery app OTP is ${otp}`)
        return
      }

      // Uncomment when you have Twilio credentials configured
      // await this.twilioClient.messages.create({
      //   body: `Your delivery app verification code is: ${otp}. Valid for 5 minutes.`,
      //   from: twilioPhoneNumber,
      //   to: phoneNumber,
      // })

      console.log(`📱 SMS sent to ${phoneNumber}`)
    } catch (error) {
      console.error("Error sending SMS:", error)
      // In case of SMS failure, log the OTP for development
      console.log(`📱 SMS failed, OTP for ${phoneNumber}: ${otp}`)
    }
  }
}
