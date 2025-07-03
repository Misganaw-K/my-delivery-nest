import { Module, forwardRef } from "@nestjs/common"
import { TypeOrmModule } from "@nestjs/typeorm"

import { OrderController } from "./order.controller"
import { OrderService } from "./order.service"
import { Order } from "./entities/order.entity"
import { Delivery } from "../delivery/entities/delivery.entity"
import { CustomerModule } from "../customer/customer.module"
import { DriverModule } from "../driver/driver.module"
import { Vehicle } from '../vehicle/entities/vehicle.entity'

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, Delivery, Vehicle]),
    forwardRef(() => CustomerModule),
    forwardRef(() => DriverModule),
  ],
  controllers: [OrderController],
  providers: [OrderService],
  exports: [OrderService, TypeOrmModule.forFeature([Order])],
})
export class OrderModule {}
