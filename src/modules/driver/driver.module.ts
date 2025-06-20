import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DriverController } from './driver.controller';
import { DriverService } from './driver.service';
import { Driver } from './entities/driver.entity';
import { User } from '../user/entities/user.entity';
import { Vehicle } from '../vehicle/entities/vehicle.entity';
import { Delivery } from '../delivery/entities/delivery.entity';
import { VehicleModule } from '../vehicle/vehicle.module';
import { AuthModule } from '../auth/auth.module';
import { DriverAvailabilityService } from './driver-availability.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Driver,
      User,
      Vehicle,
      Delivery,
    ]),
    VehicleModule,
    forwardRef(() => AuthModule),
  ],
  controllers: [DriverController],
  providers: [DriverService, DriverAvailabilityService],
  exports: [DriverService, DriverAvailabilityService],
})
export class DriverModule {} 