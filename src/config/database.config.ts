import { TypeOrmModuleOptions } from "@nestjs/typeorm"
import { User } from "../modules/user/entities/user.entity"
import { OtpVerification } from "../modules/auth/entities/otp-verification.entity"
import { PasswordReset } from "../modules/auth/entities/password-reset.entity"
import { Customer } from "../modules/customer/entities/customer.entity"
import { Driver } from "../modules/driver/entities/driver.entity"
import { Vehicle } from "../modules/vehicle/entities/vehicle.entity"
import { VehicleDocument } from "../modules/vehicle/entities/vehicle-document.entity"
import { Order } from "../modules/order/entities/order.entity"
import { Delivery } from "../modules/delivery/entities/delivery.entity"

const config: TypeOrmModuleOptions = {
  type: "postgres",
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "5432"),
  username: process.env.DB_USERNAME || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
  database: process.env.DB_NAME || "delivery_app",
  entities: [
    User,
    OtpVerification,
    PasswordReset,
    Customer,
    Driver,
    Vehicle,
    VehicleDocument,
    Order,
    Delivery
  ],
  synchronize: process.env.NODE_ENV !== "production",
  logging: process.env.NODE_ENV !== "production",
  ssl: false,
  extra: {
    connectionTimeoutMillis: 30000,
    query_timeout: 30000,
    statement_timeout: 30000,
    idle_timeout: 30000,
    max: 20,
    ssl: false
  }
}

console.log('Database Config:', {
  host: config.host,
  port: config.port,
  username: config.username,
  database: config.database,
  type: config.type
})

export const databaseConfig = config
