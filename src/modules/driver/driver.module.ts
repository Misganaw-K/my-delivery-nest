import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DriverController } from './driver.controller';
import { DriverService } from './driver.service';
import { Driver } from './entities/driver.entity';
import { Vehicle } from '../vehicle/entities/vehicle.entity';
import { User } from '../user/entities/user.entity';
import { Delivery } from '../delivery/entities/delivery.entity';
import { PasswordService } from '../auth/services/password.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Driver, User, Vehicle, Delivery]),
  ],
  controllers: [DriverController],
  providers: [DriverService, PasswordService],
  exports: [DriverService],
})
export class DriverModule {} 