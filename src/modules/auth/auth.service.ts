import { Injectable, UnauthorizedException, BadRequestException, Inject } from "@nestjs/common"
import { JwtService } from "@nestjs/jwt"
import { UserService } from '../user/user.service'
import { CustomerService } from '../customer/customer.service'
import { DriverService } from '../driver/driver.service'
import { OtpService, OtpType } from "./services/otp.service"
import { PasswordService } from "./services/password.service"
import { EmailService } from "./services/email.service"
import { UserRole } from "../../common/enums/user-role.enum"

// DTOs
import type { PhoneLoginDto } from "./dto/phone-login.dto"
import type { VerifyOtpDto } from "./dto/verify-otp.dto"
import type { AdminLoginDto } from "./dto/admin-login.dto"
import type { CreateAdminDto } from "./dto/create-admin.dto"
import type { ForgotPasswordDto } from "./dto/forgot-password.dto"
import type { ResetPasswordDto } from "./dto/reset-password.dto"
import type { ChangePasswordDto } from "./dto/change-password.dto"
import type { CompleteRegistrationDto } from "./dto/complete-registration.dto"
import type { CreateCustomerDto } from "../customer/dto/create-customer.dto"
import type { VerifyCustomerOtpDto } from "./dto/verify-customer-otp.dto"

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly otpService: OtpService,
    private readonly passwordService: PasswordService,
    private readonly emailService: EmailService,
    private readonly userService: UserService,
    private readonly customerService: CustomerService,
    private readonly driverService: DriverService,
  ) {}

  async validateAdmin(email: string, password: string) {
    const admin = await this.userService.findByEmailAndRole(email, UserRole.ADMIN)
    if (!admin) {
      throw new UnauthorizedException('Invalid credentials')
    }

    const isPasswordValid = await this.passwordService.comparePassword(password, admin.password)
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials')
    }

    return admin
  }

  async adminLogin(loginDto: AdminLoginDto) {
    const admin = await this.validateAdmin(loginDto.email, loginDto.password)
    
    const payload = {
      sub: admin.id,
      email: admin.email,
      role: UserRole.ADMIN,
    }

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: {
        id: admin.id,
        email: admin.email,
        name: admin.fullName,
        role: UserRole.ADMIN
      },
    }
  }

  async createAdmin(createAdminDto: CreateAdminDto) {
    // Check if admin with email already exists
    const existingAdmin = await this.userService.findByEmailAndRole(createAdminDto.email, UserRole.ADMIN)
    if (existingAdmin) {
      throw new BadRequestException('Admin with this email already exists')
    }

    // Hash the password
    const hashedPassword = await this.passwordService.hashPassword(createAdminDto.password)

    // Create new admin
    const admin = await this.userService.create({
      email: createAdminDto.email,
      password: hashedPassword,
      fullName: createAdminDto.fullName,
      role: UserRole.ADMIN,
      isEmailVerified: true,
      isActive: true,
    })

    // Send welcome email
    await this.emailService.sendWelcomeEmail(admin.email, admin.fullName)

    return {
      message: 'Admin created successfully',
      user: {
        id: admin.id,
        email: admin.email,
        fullName: admin.fullName,
        role: UserRole.ADMIN,
      },
    }
  }

  async customerPhoneLogin(phoneLoginDto: PhoneLoginDto) {
    const customer = await this.customerService.findByPhone(phoneLoginDto.phoneNumber)
    if(!customer){
      throw new BadRequestException('No customer found with this phone number. Please register first.')
    }

    if(!customer.isPhoneVerified){
      throw new BadRequestException('Phone number not verified. Please complete registration first.')
    }
    // Generate and send OTP
    const { otp, expiresAt } = await this.otpService.generateOtp(phoneLoginDto.phoneNumber, OtpType.LOGIN)
    await this.otpService.sendOtp(phoneLoginDto.phoneNumber, otp, OtpType.LOGIN)

    return {
      message: 'OTP sent successfully',
      isNewUser: !customer,
      expiresAt,
      testOtp: otp // TODO: Remove in production
    }
  }

  async customerRegister(phoneLoginDto: PhoneLoginDto) {
    const customer = await this.customerService.findByPhone(phoneLoginDto.phoneNumber)
    
    if (customer) {
      if (!customer.isPhoneVerified) {
        // User started registration but didn't verify phone
        // Generate and send new OTP
        const { otp, expiresAt } = await this.otpService.generateOtp(phoneLoginDto.phoneNumber, OtpType.REGISTRATION)
        await this.otpService.sendOtp(phoneLoginDto.phoneNumber, otp, OtpType.REGISTRATION)

        return {
          message: 'Continue your registration. New OTP sent successfully.',
          isRegistrationIncomplete: true,
          expiresAt,
          testOtp: otp // TODO: Remove in production
        }
      }
      
      if (!customer.isProfileComplete) {
        throw new BadRequestException('Phone number already registered but profile incomplete. Please use the login flow to complete your profile.')
      }
      
      throw new BadRequestException('Phone number already registered. Please use the login flow.')
    }
    
    // Generate and send OTP for new registration
    const { otp, expiresAt } = await this.otpService.generateOtp(phoneLoginDto.phoneNumber, OtpType.REGISTRATION)
    await this.otpService.sendOtp(phoneLoginDto.phoneNumber, otp, OtpType.REGISTRATION)

    return {
      message: 'Registration OTP sent successfully',
      isNewUser: true,
      expiresAt,
      testOtp: otp // TODO: Remove in production
    }
  }

  async driverPhoneLogin(phoneLoginDto: PhoneLoginDto) {
    const driver = await this.driverService.findByPhone(phoneLoginDto.phoneNumber)
    if(!driver){
      throw new BadRequestException('No driver found with this phone number. Please register first.')
    }
    if(!driver.isPhoneVerified){
      throw new BadRequestException('Phone number not verified. Please complete registration first.')
    }
    // Generate and send OTP
    const { otp, expiresAt } = await this.otpService.generateOtp(phoneLoginDto.phoneNumber, OtpType.LOGIN)
    await this.otpService.sendOtp(phoneLoginDto.phoneNumber, otp, OtpType.LOGIN)

    return {
      message: 'OTP sent successfully',
      isNewUser: !driver,
      expiresAt,
      testOtp: otp // TODO: Remove in production
    }
  }

  async verifyOtp(verifyOtpDto: VerifyOtpDto) {
    // Always use LOGIN type for verification since this is a login flow
    const otpType = OtpType.LOGIN;

    const { isValid, attempts } = await this.otpService.verifyOtp(
      verifyOtpDto.phoneNumber,
      verifyOtpDto.otp,
      otpType
    )

    if (!isValid) {
      if (attempts >= 3) {
        throw new UnauthorizedException('Too many failed attempts. Please request a new OTP.')
      }
      throw new UnauthorizedException('Invalid OTP')
    }

    let user
    let role

    if (verifyOtpDto.userType === 'customer') {
      user = await this.customerService.findByPhone(verifyOtpDto.phoneNumber)
      role = 'customer'
      
      if (!user) {
        throw new UnauthorizedException('No customer found with this phone number. Please register first.')
      }

      // Check if user has completed registration
      if (!user.isPhoneVerified) {
        throw new UnauthorizedException('Phone number not verified. Please complete registration first.')
      }
    } else if (verifyOtpDto.userType === 'driver') {
      user = await this.driverService.findByPhone(verifyOtpDto.phoneNumber)
      role = 'driver'
      
      if (!user) {
        throw new UnauthorizedException('No driver found with this phone number. Please register first.')
      }
    } else {
      throw new BadRequestException('Invalid user type')
    }

    const payload = {
      sub: user.id,
      phone: user.phoneNumber,
      role: role,
      isProfileComplete: user.isProfileComplete || false,
      type: 'login'
    }

    // Invalidate OTP after successful verification
    await this.otpService.invalidateOtp(verifyOtpDto.phoneNumber, otpType)

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: {
        id: user.id,
        phoneNumber: user.phoneNumber,
        fullName: user.fullName,
        role: role,
        isProfileComplete: user.isProfileComplete || false,
      },
    }
  }

  // Password management
  async forgotPassword(forgotPasswordDto: ForgotPasswordDto) {
    const { email } = forgotPasswordDto
    const admin = await this.userService.findByEmailAndRole(email, UserRole.ADMIN)

    if (admin) {
      await this.passwordService.requestPasswordReset(email)
    }

    return {
      message: "If an account with this email exists, a password reset link has been sent.",
    }
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto) {
    const { token, newPassword } = resetPasswordDto
    await this.passwordService.resetPassword(token, newPassword)

    return {
      message: "Password has been reset successfully.",
    }
  }

  async changePassword(userId: string, changePasswordDto: ChangePasswordDto) {
    const { currentPassword, newPassword } = changePasswordDto
    await this.passwordService.changePassword(userId, currentPassword, newPassword)

    return {
      message: "Password changed successfully.",
    }
  }

  async completeRegistration(completeRegistrationDto: CompleteRegistrationDto, token: string) {
    try {
      const decoded = this.jwtService.verify(token)
      const { sub: userId, phone, role } = decoded

      if (!userId || !phone || !role) {
        throw new UnauthorizedException('Invalid token')
      }

      let user
      if (role === 'customer') {
        user = await this.customerService.findOne(userId)
        if (!user) {
          throw new UnauthorizedException('User not found')
        }

        // Update customer profile
        const updateData: Partial<CreateCustomerDto> = {
          fullName: completeRegistrationDto.fullName,
          email: completeRegistrationDto.email,
          address: completeRegistrationDto.address,
          isProfileComplete: true,
          latitude: completeRegistrationDto.latitude,
          longitude: completeRegistrationDto.longitude,
        }

        user = await this.customerService.update(userId, updateData)
      } else if (role === 'driver') {
        user = await this.driverService.findById(userId)
        if (!user) {
          throw new UnauthorizedException('User not found')
        }

        // Update driver profile
        user = await this.driverService.update(userId, {
          fullName: completeRegistrationDto.fullName,
          email: completeRegistrationDto.email,
          address: completeRegistrationDto.address,
          latitude: completeRegistrationDto.latitude,
          longitude: completeRegistrationDto.longitude,
          isProfileComplete: true,
        })
      } else {
        throw new BadRequestException('Invalid user role')
      }

      // Generate new token with updated user info
      const payload = {
        sub: user.id,
        phone: user.phoneNumber,
        role: role,
        isProfileComplete: true,
      }

      return {
        access_token: await this.jwtService.signAsync(payload),
        user: {
          id: user.id,
          fullName: user.fullName,
          phoneNumber: user.phoneNumber,
          email: user.email,
          role: role,
          isProfileComplete: true,
        },
      }
    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        throw new UnauthorizedException('Invalid token')
      }
      throw error
    }
  }

  async verifyCustomerOtp(verifyOtpDto: VerifyCustomerOtpDto) {
    const { isValid, attempts } = await this.otpService.verifyOtp(
      verifyOtpDto.phoneNumber,
      verifyOtpDto.otp,
      OtpType.REGISTRATION
    )

    if (!isValid) {
      if (attempts >= 3) {
        throw new UnauthorizedException('Too many failed attempts. Please request a new OTP.')
      }
      throw new UnauthorizedException('Invalid OTP')
    }

    let user = await this.customerService.findByPhone(verifyOtpDto.phoneNumber)
      
    if (!user) {
      // Create new customer if not exists
      user = await this.customerService.create({
        phoneNumber: verifyOtpDto.phoneNumber,
        fullName: '', // Required field
        isPhoneVerified: true,
        isProfileComplete: false
      })
    } else {
      // Update existing user's phone verification status
      user = await this.customerService.update(user.id, {
        isPhoneVerified: true
      })
    }

    const payload = {
      sub: user.id,
      phone: user.phoneNumber,
      role: 'customer',
      isProfileComplete: user.isProfileComplete || false,
      type: 'registration'
    }

    // Invalidate OTP after successful verification
    await this.otpService.invalidateOtp(verifyOtpDto.phoneNumber, OtpType.REGISTRATION)

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: {
        id: user.id,
        phoneNumber: user.phoneNumber,
        role: 'customer',
        isProfileComplete: user.isProfileComplete || false,
      },
    }
  }

  async completeCustomerRegistration(completeRegistrationDto: CompleteRegistrationDto, token: string) {
    try {
      // Get JWT secret from environment
      const jwtSecret = process.env.JWT_SECRET;
      if (!jwtSecret) {
        throw new UnauthorizedException('JWT configuration error');
      }

      // Verify and decode the token
      let decoded;
      try {
        decoded = await this.jwtService.verifyAsync(token, {
          secret: jwtSecret
        });
      } catch (error) {
        console.error('Token verification error:', error.message);
        if (error.name === 'TokenExpiredError') {
          throw new UnauthorizedException('Token has expired. Please get a new token.');
        }
        throw new UnauthorizedException('Invalid token. Please verify OTP again.');
      }

      const { sub: userId, phone, role, type } = decoded;

      if (!userId || !phone || role !== 'customer') {
        console.error('Invalid token payload:', decoded);
        throw new UnauthorizedException('Invalid token format');
      }

      // Only allow registration tokens for profile completion
      if (type !== 'registration') {
        throw new UnauthorizedException('Invalid token type. Please use the token from registration flow.');
      }

      const user = await this.customerService.findOne(userId);
      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      // Update customer profile
      const updateData: Partial<CreateCustomerDto> = {
        fullName: completeRegistrationDto.fullName,
        email: completeRegistrationDto.email,
        address: completeRegistrationDto.address,
        isProfileComplete: true,
        latitude: completeRegistrationDto.latitude,
        longitude: completeRegistrationDto.longitude,
      };

      const updatedUser = await this.customerService.update(userId, updateData);

      // Generate new token with updated user info
      const newPayload = {
        sub: updatedUser.id,
        phone: updatedUser.phoneNumber,
        role: 'customer',
        isProfileComplete: true,
        type: 'registration'
      };

      const newToken = await this.jwtService.signAsync(newPayload, {
        secret: jwtSecret
      });

      return {
        message: 'Profile completed successfully',
        access_token: newToken,
        user: {
          id: updatedUser.id,
          phoneNumber: updatedUser.phoneNumber,
          fullName: updatedUser.fullName,
          email: updatedUser.email,
          address: updatedUser.address,
          role: 'customer',
          isProfileComplete: true,
        },
      };
    } catch (error) {
      if (error.status === 401) {
        throw error;
      }
      console.error('Complete registration error:', error);
      throw new UnauthorizedException('Token verification failed');
    }
  }
}
