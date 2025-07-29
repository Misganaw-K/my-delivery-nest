import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DriverRating } from './entities/driver-rating.entity';
import { Driver } from '../driver/entities/driver.entity';
import { Order } from '../order/entities/order.entity';
import { Customer } from '../customer/entities/customer.entity';
import { DriverRatingService } from './driver-rating.service';
import { DriverRatingController } from './driver-rating.controller';

@Module({
  imports: [TypeOrmModule.forFeature([DriverRating, Driver, Order, Customer])],
  providers: [DriverRatingService],
  controllers: [DriverRatingController],
  exports: [DriverRatingService],
})
export class DriverRatingModule {} 