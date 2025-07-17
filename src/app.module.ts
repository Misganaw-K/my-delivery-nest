import { Module } from "@nestjs/common"
import { TypeOrmModule } from "@nestjs/typeorm"
import { ConfigModule, ConfigService } from "@nestjs/config"
import { ThrottlerModule } from "@nestjs/throttler"
import { ScheduleModule } from "@nestjs/schedule"
import { EventEmitterModule } from "@nestjs/event-emitter"
import { ServeStaticModule } from "@nestjs/serve-static"
import { join } from "path"

import { validate } from "./config/env.validation"
import { databaseConfig } from "./config/database.config"

// Core Modules
import { AuthModule } from "./modules/auth/auth.module"
import { CustomerModule } from "./modules/customer/customer.module"
import { DriverModule } from "./modules/driver/driver.module"
import { VehicleModule } from "./modules/vehicle/vehicle.module"
import { OrderModule } from "./modules/order/order.module"
import { DeliveryModule } from "./modules/delivery/delivery.module"
import { StatisticsModule } from "./modules/statistics/statistics.module"
import { TrackingModule } from "./modules/tracking/tracking.module"
import { HealthModule } from "./modules/health/health.module"
import { UserModule } from "./modules/user/user.module"
import { SettingModule } from "./modules/setting/setting.module"
import { DriverRatingModule } from "./modules/driver-rating/driver-rating.module"

// Additional Modules
import { CacheModule } from "./modules/cache/cache.module"
import { LoggerModule } from "./modules/logger/logger.module"
import { FileUploadModule } from "./modules/file-upload/file-upload.module"
import { PaymentModule } from "./modules/payment/payment.module"
import { PushNotificationModule } from "./modules/push-notification/push-notification.module"
import { SharedModule } from "./modules/shared/shared.module"
import { DatabaseModule } from "./database/database.module"

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      validate,
      envFilePath: [".env", ".env.local"],
    }),

    // Database - Fixed configuration
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_HOST', 'localhost'),
        port: configService.get('DB_PORT', 5432),
        username: configService.get('DB_USERNAME', 'postgres'),
        password: configService.get('DB_PASSWORD', 'postgres'),
        database: configService.get('DB_NAME', 'delivery_app'),
        entities: databaseConfig.entities,
        synchronize: configService.get('NODE_ENV') !== 'production',
        logging: configService.get('NODE_ENV') !== 'production',
        ssl: configService.get('NODE_ENV') === 'production' ? { rejectUnauthorized: false } : false,
        extra: {
          connectionLimit: 10,
          acquireTimeout: 60000,
          timeout: 60000,
        },
      }),
      inject: [ConfigService],
    }),

    // Database seeding and shared services
    DatabaseModule,
    SharedModule,

    // Static file serving
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, "..", "uploads"),
      serveRoot: "/uploads",
    }),

    // Rate limiting
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 10
    }]),

    // Scheduling
    ScheduleModule.forRoot(),

    // Event emitter
    EventEmitterModule.forRoot(),

    // Cache
    CacheModule,

    // Core modules
    AuthModule,
    UserModule,
    CustomerModule,
    DriverModule,
    VehicleModule,
    OrderModule,
    DeliveryModule,
    StatisticsModule,
    TrackingModule,
    HealthModule,
    SettingModule,

    // Additional modules
    LoggerModule,
    FileUploadModule,
    PaymentModule,
    PushNotificationModule,
    DriverRatingModule,
  ],
  providers: []
})
export class AppModule {}
