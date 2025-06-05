import { Module } from "@nestjs/common"
import { TypeOrmModule } from "@nestjs/typeorm"

import { StatisticsController } from "./statistics.controller"
import { StatisticsService } from "./statistics.service"
import { User } from "../user/entities/user.entity"
import { Order } from "../order/entities/order.entity"
import { Delivery } from "../delivery/entities/delivery.entity"
import { Vehicle } from "../vehicle/entities/vehicle.entity"

@Module({
  imports: [TypeOrmModule.forFeature([User, Order, Delivery, Vehicle])],
  controllers: [StatisticsController],
  providers: [StatisticsService],
  exports: [StatisticsService],
})
export class StatisticsModule {}
