import { Module } from "@nestjs/common"
import { TypeOrmModule } from "@nestjs/typeorm"
import { ConfigModule, ConfigService } from "@nestjs/config"
import { ThrottlerModule } from "@nestjs/throttler"
import { ScheduleModule } from "@nestjs/schedule"
import { EventEmitterModule } from "@nestjs/event-emitter"
import { ServeStaticModule } from "@nestjs/serve-static"
import { join } from "path"
import { DataSource } from "typeorm"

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

// Additional Modules
import { CacheModule } from "./modules/cache/cache.module"
import { LoggerModule } from "./modules/logger/logger.module"
import { FileUploadModule } from "./modules/file-upload/file-upload.module"
import { PaymentModule } from "./modules/payment/payment.module"
import { PushNotificationModule } from "./modules/push-notification/push-notification.module"
import { SharedModule } from "./modules/shared/shared.module"
import { DatabaseModule } from "./database/database.module"

// Create DataSource
const dataSource = new DataSource({
  type: "postgres",
  host: "localhost",
  port: 5432,
  username: "postgres",
  password: "postgres",
  database: "delivery_app",
  entities: databaseConfig.entities,
  synchronize: true,
  logging: true,
  ssl: false,
  extra: {
    connectionLimit: 10,
    acquireTimeout: 60000,
    timeout: 60000,
  },
  retryAttempts: 3,
  retryDelay: 3000,
})

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      validate,
      envFilePath: [".env", ".env.local"],
    }),

    // Database
    TypeOrmModule.forRootAsync({
      useFactory: async () => {
        await dataSource.initialize()
        return dataSource.options
      },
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
  ],
  providers: []
})
export class AppModule {}
