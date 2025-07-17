import { Module, forwardRef } from "@nestjs/common"
import { TypeOrmModule } from "@nestjs/typeorm"

import { OrderController } from "./order.controller"
import { OrderService } from "./order.service"
import { Order } from "./entities/order.entity"
import { Delivery } from "../delivery/entities/delivery.entity"
import { Customer } from "../customer/entities/customer.entity"
import { CustomerModule } from "../customer/customer.module"
import { DriverModule } from "../driver/driver.module"
import { Vehicle } from '../vehicle/entities/vehicle.entity'
import { DeliveryModule } from '../delivery/delivery.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, Delivery, Vehicle, Customer]),
    forwardRef(() => CustomerModule),
    forwardRef(() => DriverModule),
    forwardRef(() => DeliveryModule),
  ],
  controllers: [OrderController],
  providers: [OrderService],
  exports: [OrderService, TypeOrmModule.forFeature([Order])],
})
export class OrderModule {}
