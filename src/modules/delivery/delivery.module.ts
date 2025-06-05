import { Module } from "@nestjs/common"
import { TypeOrmModule } from "@nestjs/typeorm"

import { DeliveryController } from "./delivery.controller"
import { DeliveryService } from "./delivery.service"
import { Delivery } from "./entities/delivery.entity"
import { Order } from "../order/entities/order.entity"
import { User } from "../user/entities/user.entity"
import { DriverModule } from '../driver/driver.module'

@Module({
  imports: [
    TypeOrmModule.forFeature([Delivery, Order, User]),
    DriverModule,
  ],
  controllers: [DeliveryController],
  providers: [DeliveryService],
  exports: [DeliveryService, TypeOrmModule],
})
export class DeliveryModule {}
