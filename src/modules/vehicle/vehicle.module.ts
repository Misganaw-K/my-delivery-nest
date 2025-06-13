import { Module } from "@nestjs/common"
import { TypeOrmModule } from "@nestjs/typeorm"

import { VehicleController } from "./vehicle.controller"
import { VehicleService } from "./vehicle.service"
import { Vehicle } from "./entities/vehicle.entity"
import { VehicleDocument } from "./entities/vehicle-document.entity"
import { User } from "../user/entities/user.entity"
import { Driver } from "../driver/entities/driver.entity"

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Vehicle,
      VehicleDocument,
      User,
      Driver,
    ]),
  ],
  controllers: [VehicleController],
  providers: [VehicleService],
  exports: [VehicleService],
})
export class VehicleModule {}
