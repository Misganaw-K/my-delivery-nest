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
import { SavedAddress } from "../modules/customer/entities/saved-address.entity"
import { DeliverySetting } from "../modules/setting/entities/delivery-setting.entity";
import { DeliveryOtp } from "../modules/delivery/entities/delivery-otp.entity";
import { DriverRating } from '../modules/driver-rating/entities/driver-rating.entity';

export const databaseConfig: TypeOrmModuleOptions = {
  type: "postgres",
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT) || 5432,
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
    Delivery,
    SavedAddress,
    DeliverySetting,
    DeliveryOtp,
    DriverRating,
  ],
  synchronize: process.env.NODE_ENV !== 'production',
  logging: process.env.NODE_ENV !== 'production',
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  extra: {
    connectionLimit: 10,
    acquireTimeout: 60000,
    timeout: 60000,
  },
}
