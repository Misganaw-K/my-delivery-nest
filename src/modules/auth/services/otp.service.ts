import { Injectable, BadRequestException } from "@nestjs/common"
import { ConfigService } from "@nestjs/config"
import { DataSource, LessThan, MoreThan } from "typeorm"
import * as twilio from 'twilio'

import { OtpVerification } from "../entities/otp-verification.entity"

export enum OtpType {
  REGISTRATION = 'registration',
  LOGIN = 'login'
}

@Injectable()
export class OtpService {
  private readonly otpRepository
  private readonly twilioClient: twilio.Twilio
  private readonly OTP_EXPIRY_MINUTES = 5

  constructor(
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
  ) {
    this.otpRepository = this.dataSource.getRepository(OtpVerification)
    const accountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID')
    const authToken = this.configService.get<string>('TWILIO_AUTH_TOKEN')

    if (accountSid && authToken) {
      this.twilioClient = twilio(accountSid, authToken)
    }
  }

  async generateOtp(phoneNumber: string, type: OtpType = OtpType.LOGIN): Promise<{ otp: string; expiresAt: Date }> {
    // Clean up expired OTPs for this phone number and type
    await this.otpRepository.delete({
      phoneNumber,
      type,
      expiresAt: LessThan(new Date()),
    })

    // Check for existing valid OTP
    const existingOtp = await this.otpRepository.findOne({
      where: {
        phoneNumber,
        type,
        isUsed: false,
        expiresAt: MoreThan(new Date()),
      },
    })

    if (existingOtp && existingOtp.attempts >= 3) {
      throw new BadRequestException("Too many OTP attempts. Please try again later.")
    }

    // Generate 6-digit OTP with no newlines
    const otp = Math.floor(100000 + Math.random() * 900000).toString()
    const expiresAt = new Date(Date.now() + this.OTP_EXPIRY_MINUTES * 60 * 1000)

    // Save OTP to database
    const otpVerification = this.otpRepository.create({
      phoneNumber,
      otp,
      type,
      expiresAt,
      attempts: 0,
    })

    await this.otpRepository.save(otpVerification)

    return { otp, expiresAt }
  }

  async sendOtp(phoneNumber: string, otp: string, type: OtpType): Promise<void> {
    const isDevelopment = this.configService.get("NODE_ENV") === "development"
    const purpose = type === OtpType.REGISTRATION ? 'registration' : 'login'

    if (isDevelopment) {
      // In development, just log the OTP
      console.log(`📱 SMS to ${phoneNumber}: Your ${purpose} verification code is ${otp}`)
      return
    }

    try {
      // Production SMS sending with Twilio
      const twilioPhoneNumber = this.configService.get("TWILIO_PHONE_NUMBER")

      if (!twilioPhoneNumber) {
        console.warn("Twilio phone number not configured, logging OTP instead")
        console.log(`📱 SMS to ${phoneNumber}: Your ${purpose} verification code is ${otp}`)
        return
      }

      if (this.twilioClient) {
        await this.twilioClient.messages.create({
          body: `Your ${purpose} verification code is: ${otp}. Valid for ${this.OTP_EXPIRY_MINUTES} minutes.`,
          from: twilioPhoneNumber,
          to: phoneNumber,
        })
      } else {
        console.log(`Development ${purpose} OTP for ${phoneNumber}: ${otp}`)
      }
    } catch (error) {
      console.error("Error sending SMS:", error)
      console.log(`📱 SMS failed, ${purpose} OTP for ${phoneNumber}: ${otp}`)
    }
  }

  async verifyOtp(phoneNumber: string, otp: string, type: OtpType = OtpType.LOGIN): Promise<{ isValid: boolean; attempts: number }> {
    const otpVerification = await this.otpRepository.findOne({
      where: {
        phoneNumber,
        type,
        isUsed: false,
        expiresAt: MoreThan(new Date()),
      },
      order: { createdAt: 'DESC' }
    })

    if (!otpVerification) {
      return { isValid: false, attempts: 0 }
    }

    // Increment attempts
    otpVerification.attempts += 1
    await this.otpRepository.save(otpVerification)

    // Compare OTP values after trimming any whitespace
    const isValid = otpVerification.otp.trim() === otp.trim()

    if (isValid) {
      // Mark OTP as used if valid
      otpVerification.isUsed = true
      await this.otpRepository.save(otpVerification)
    }

    return { 
      isValid,
      attempts: otpVerification.attempts
    }
  }

  async invalidateOtp(phoneNumber: string, type: OtpType = OtpType.LOGIN): Promise<void> {
    await this.otpRepository.update(
      {
        phoneNumber,
        type,
        isUsed: false,
        expiresAt: MoreThan(new Date()),
      },
      {
        isUsed: true,
      }
    )
  }
}
