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

export const databaseConfig: TypeOrmModuleOptions = {
  type: "postgres",
  host: "localhost",
  port: 5432,
  username: "postgres",
  password: "postgres",
  database: "delivery_app",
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
}
