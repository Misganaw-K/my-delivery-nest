import { Controller, Post, Put, Body, Headers, UseGuards, Request, Inject, HttpCode, HttpStatus, UnauthorizedException, UseInterceptors, UploadedFile } from "@nestjs/common"
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiHeader, ApiConsumes } from "@nestjs/swagger"
import { ThrottlerGuard } from "@nestjs/throttler"
import { FileInterceptor } from "@nestjs/platform-express"
import { diskStorage } from "multer"
import { extname } from "path"

import { AuthService } from "./auth.service"
import { Public } from "../../common/decorators/public.decorator"
import { Roles } from "../../common/decorators/roles.decorator"
import { UserRole } from "../../common/enums/user-role.enum"
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard"
import { RolesGuard } from "../../common/guards/roles.guard"

// DTOs
import { PhoneLoginDto } from "./dto/phone-login.dto"
import { VerifyOtpDto } from "./dto/verify-otp.dto"
import { VerifyCustomerOtpDto } from "./dto/verify-customer-otp.dto"
import { CompleteRegistrationDto } from "./dto/complete-registration.dto"
import { AdminLoginDto } from "./dto/admin-login.dto"
import { CreateAdminDto } from "./dto/create-admin.dto"
import { ForgotPasswordDto } from "./dto/forgot-password.dto"
import { ResetPasswordDto } from "./dto/reset-password.dto"
import { ChangePasswordDto } from "./dto/change-password.dto"

@ApiTags("Authentication")
@Controller("auth")
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(
    @Inject(AuthService)
    private readonly authService: AuthService
  ) {}

  // Customer Registration Flow
  @Public()
  @Post("customer/register")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: "Start customer registration with phone number",
    description: "Send registration OTP to customer's phone number to start registration process. Handles new registrations and incomplete registrations."
  })
  @ApiResponse({ 
    status: 200, 
    description: "Registration OTP sent successfully",
    schema: {
      oneOf: [
        {
          example: {
            message: "Registration OTP sent successfully",
            isNewUser: true,
            expiresAt: "2025-06-04T19:08:10.347Z",
            testOtp: "123456" // Only in development
          },
          description: "Response for new user registration"
        },
        {
          example: {
            message: "Continue your registration. New OTP sent successfully.",
            isRegistrationIncomplete: true,
            expiresAt: "2025-06-04T19:08:10.347Z",
            testOtp: "123456" // Only in development
          },
          description: "Response for incomplete registration"
        }
      ]
    }
  })
  @ApiResponse({
    status: 400,
    description: "Phone number already registered",
    schema: {
      oneOf: [
        {
          example: {
            message: "Phone number already registered. Please use the login flow.",
            error: "Bad Request",
            statusCode: 400
          },
          description: "When phone is already registered with complete profile"
        },
        {
          example: {
            message: "Phone number already registered but profile incomplete. Please use the login flow to complete your profile.",
            error: "Bad Request",
            statusCode: 400
          },
          description: "When phone is registered but profile is incomplete"
        }
      ]
    }
  })
  async customerRegister(@Body() phoneLoginDto: PhoneLoginDto) {
    return this.authService.customerRegister(phoneLoginDto)
  }

  @Public()
  @Post("customer/verify-otp")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: "Verify registration OTP",
    description: "Verify the registration OTP sent to customer's phone number"
  })
  @ApiResponse({ 
    status: 200, 
    description: "OTP verified successfully",
    schema: {
      example: {
        access_token: "jwt_token_here",
        user: {
          id: "user_id",
          phoneNumber: "+251911234567",
          role: "customer",
          isProfileComplete: false
        }
      }
    }
  })
  async verifyCustomerOtp(@Body() verifyOtpDto: VerifyCustomerOtpDto) {
    return this.authService.verifyCustomerOtp(verifyOtpDto)
  }

  @Public()
  @Post("customer/complete-registration")
  @ApiBearerAuth('access-token')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ 
    summary: "Complete customer registration after OTP verification",
    description: "Complete the customer profile by adding full name, email, address, and optional profile photo. Use the token received from verify-otp endpoint."
  })
  @ApiResponse({ 
    status: 201, 
    description: "Registration completed successfully",
    schema: {
      example: {
        message: "Profile completed successfully",
        access_token: "new_jwt_token_here",
        user: {
          id: "user_id",
          phoneNumber: "+251911234567",
          fullName: "John Doe",
          email: "john@example.com",
          address: "123 Main St",
          gender: "MALE",
          dateOfBirth: "1990-01-01",
          profileImage: "/uploads/profiles/image.jpg",
          role: "customer",
          isProfileComplete: true
        }
      }
    }
  })
  @ApiResponse({
    status: 401,
    description: "Invalid or missing token",
    schema: {
      example: {
        message: "Authorization header is required. Add token from verify-otp response.",
        statusCode: 401,
        error: "Unauthorized"
      }
    }
  })
  @UseInterceptors(FileInterceptor('profileImage', {
    storage: diskStorage({
      destination: './uploads/profiles',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
        cb(null, `${uniqueSuffix}${extname(file.originalname)}`)
      }
    }),
    fileFilter: (req, file, cb) => {
      if (!file.originalname.match(/\.(jpg|jpeg|png)$/)) {
        return cb(new Error('Only image files are allowed!'), false)
      }
      cb(null, true)
    },
    limits: {
      fileSize: 5 * 1024 * 1024 // 5MB limit
    }
  }))
  async completeCustomerRegistration(
    @Body() completeRegistrationDto: CompleteRegistrationDto,
    @Headers('authorization') authorization?: string,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!authorization) {
      throw new UnauthorizedException('Authorization header is required. Add token from verify-otp response.');
    }

    if (!authorization.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token must be a Bearer token. Format: Bearer <token>');
    }

    const token = authorization.substring(7).trim();
    if (!token) {
      throw new UnauthorizedException('Token is required. Use token from verify-otp response.');
    }

    const registrationData = {
      ...completeRegistrationDto,
      profileImage: file ? `/uploads/profiles/${file.filename}` : undefined
    };

    return this.authService.completeCustomerRegistration(registrationData, token);
  }

  // Customer Login
  @Public()
  @Post("customer/login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: "Customer login with phone number",
    description: "Send login OTP to existing customer's phone number"
  })
  @ApiResponse({ 
    status: 200, 
    description: "Login OTP sent successfully",
    schema: {
      example: {
        message: "OTP sent successfully",
        isNewUser: false,
        expiresAt: "2025-06-04T19:08:10.347Z",
        testOtp: "123456" // Only in development
      }
    }
  })
  async customerLogin(@Body() phoneLoginDto: PhoneLoginDto) {
    return this.authService.customerPhoneLogin(phoneLoginDto)
  }

  // Driver Authentication
  @Public()
  @Post("driver/login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Driver login with phone number" })
  @ApiResponse({ status: 200, description: "OTP sent successfully" })
  async driverLogin(@Body() phoneLoginDto: PhoneLoginDto) {
    return this.authService.driverPhoneLogin(phoneLoginDto)
  }

  @Public()
  @Post("verify-otp")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Verify OTP for driver" })
  @ApiResponse({ status: 200, description: "OTP verified successfully" })
  async verifyOtp(@Body() verifyOtpDto: VerifyOtpDto) {
    return this.authService.verifyOtp(verifyOtpDto)
  }

  // Email-based authentication (Admins)
  @Public()
  @Post("admin/login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Admin login with email and password" })
  @ApiResponse({ status: 200, description: "Admin logged in successfully" })
  async adminLogin(@Body() adminLoginDto: AdminLoginDto) {
    return this.authService.adminLogin(adminLoginDto)
  }

  @Post("admin/create")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Create new admin user (Admin only)" })
  @ApiResponse({ status: 201, description: "Admin created successfully" })
  async createAdmin(@Body() createAdminDto: CreateAdminDto) {
    return this.authService.createAdmin(createAdminDto)
  }

  // Password management (All users)
  @Public()
  @Post("forgot-password")
  @ApiOperation({ summary: "Request password reset (Admin users only)" })
  @ApiResponse({ status: 200, description: "Password reset email sent" })
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return this.authService.forgotPassword(forgotPasswordDto)
  }

  @Public()
  @Post("reset-password")
  @ApiOperation({ summary: "Reset password with token" })
  @ApiResponse({ status: 200, description: "Password reset successfully" })
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    return this.authService.resetPassword(resetPasswordDto)
  }

  @Put("change-password")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Change password (All authenticated users)" })
  @ApiResponse({ status: 200, description: "Password changed successfully" })
  async changePassword(@Body() changePasswordDto: ChangePasswordDto, @Request() req) {
    return this.authService.changePassword(req.user.id, changePasswordDto)
  }
}
