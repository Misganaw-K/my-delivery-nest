import { Module } from "@nestjs/common"
import { TypeOrmModule } from "@nestjs/typeorm"

import { VehicleController } from "./vehicle.controller"
import { VehicleService } from "./vehicle.service"
import { Vehicle } from "./entities/vehicle.entity"
import { User } from "../user/entities/user.entity"

@Module({
  imports: [TypeOrmModule.forFeature([Vehicle, User])],
  controllers: [VehicleController],
  providers: [VehicleService],
  exports: [VehicleService],
})
export class VehicleModule {}
