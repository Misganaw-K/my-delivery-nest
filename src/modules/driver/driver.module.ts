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
import { OrderModule } from '../order/order.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Driver,
      User,
      Vehicle,
      Delivery,
    ]),
    forwardRef(() => VehicleModule),
    forwardRef(() => AuthModule),
    forwardRef(() => OrderModule),
  ],
  controllers: [DriverController],
  providers: [DriverService],
  exports: [DriverService],
})
export class DriverModule {} 