import { Module } from "@nestjs/common"
import { TypeOrmModule } from "@nestjs/typeorm"

import { DeliveryController } from "./delivery.controller"
import { DeliveryService } from "./delivery.service"
import { Delivery } from "./entities/delivery.entity"
import { Order } from "../order/entities/order.entity"
import { User } from "../user/entities/user.entity"
import { Driver } from "../driver/entities/driver.entity"
import { DriverModule } from '../driver/driver.module'
import { DeliveryOtp } from './entities/delivery-otp.entity';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Delivery, Order, User, Driver, DeliveryOtp]),
    DriverModule,
    NotificationModule,
  ],
  controllers: [DeliveryController],
  providers: [DeliveryService],
  exports: [DeliveryService, TypeOrmModule],
})
export class DeliveryModule {}
