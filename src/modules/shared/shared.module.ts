import { Module, Global } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';

import { PasswordService } from '../auth/services/password.service';
import { EmailService } from '../auth/services/email.service';
import { OtpService } from '../auth/services/otp.service';
import { PasswordReset } from '../auth/entities/password-reset.entity';
import { OtpVerification } from '../auth/entities/otp-verification.entity';
import { User } from '../user/entities/user.entity';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([User, PasswordReset, OtpVerification]),
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '24h' },
      }),
      inject: [ConfigService],
    }),
    ConfigModule
  ],
  providers: [PasswordService, EmailService, OtpService, Reflector],
  exports: [
    PasswordService,
    EmailService,
    OtpService,
    JwtModule,
    TypeOrmModule.forFeature([User, PasswordReset, OtpVerification]),
    Reflector
  ],
})
export class SharedModule {} 