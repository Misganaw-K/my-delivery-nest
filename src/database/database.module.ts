import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { DatabaseSeeder } from './database.seeder';
import { User } from '../modules/user/entities/user.entity';
import { PasswordService } from '../modules/auth/services/password.service';
import { EmailService } from '../modules/auth/services/email.service';
import { PasswordReset } from '../modules/auth/entities/password-reset.entity';
import { DeliverySetting } from '../modules/setting/entities/delivery-setting.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, PasswordReset, DeliverySetting]),
    ConfigModule
  ],
  providers: [
    DatabaseSeeder,
    PasswordService,
    EmailService
  ]
})
export class DatabaseModule {} 