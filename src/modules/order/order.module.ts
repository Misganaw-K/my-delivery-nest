import { Module } from "@nestjs/common"
import { TypeOrmModule } from "@nestjs/typeorm"

import { OrderController } from "./order.controller"
import { OrderService } from "./order.service"
import { Order } from "./entities/order.entity"
import { DeliveryModule } from "../delivery/delivery.module"
import { CustomerModule } from "../customer/customer.module"
import { DriverModule } from "../driver/driver.module"

@Module({
  imports: [
    TypeOrmModule.forFeature([Order]),
    DeliveryModule,
    CustomerModule,
    DriverModule,
  ],
  controllers: [OrderController],
  providers: [OrderService],
  exports: [OrderService],
})
export class OrderModule {}
