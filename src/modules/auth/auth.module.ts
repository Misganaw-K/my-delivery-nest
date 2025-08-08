import { Module, forwardRef } from "@nestjs/common"
import { JwtModule } from "@nestjs/jwt"
import { PassportModule } from "@nestjs/passport"
import { TypeOrmModule } from "@nestjs/typeorm"
import { ConfigModule, ConfigService } from "@nestjs/config"
import { Reflector } from "@nestjs/core"

import { AuthController } from "./auth.controller"
import { AuthService } from "./auth.service"
import { OtpService } from "./services/otp.service"
import { EmailService } from "./services/email.service"
import { PasswordService } from "./services/password.service"
import { JwtStrategy } from "./strategies/jwt.strategy"
import { LocalStrategy } from "./strategies/local.strategy"

import { User } from "../user/entities/user.entity"
import { Driver } from "../driver/entities/driver.entity"
import { Customer } from "../customer/entities/customer.entity"
import { OtpVerification } from "./entities/otp-verification.entity"
import { PasswordReset } from "./entities/password-reset.entity"
import { CustomerModule } from '../customer/customer.module'
import { DriverModule } from '../driver/driver.module'
import { SharedModule } from "../shared/shared.module"
import { UserModule } from "../user/user.module"

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Driver, Customer, OtpVerification, PasswordReset]),
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>("JWT_SECRET"),
        signOptions: {
          expiresIn: configService.get<string>("JWT_EXPIRES_IN", "7d"),
        },
      }),
      inject: [ConfigService],
    }),
    forwardRef(() => UserModule),
    forwardRef(() => CustomerModule),
    forwardRef(() => DriverModule),
    SharedModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    OtpService,
    EmailService,
    PasswordService,
    JwtStrategy,
    LocalStrategy,
    Reflector
  ],
  exports: [AuthService, JwtStrategy],
})
export class AuthModule {}
