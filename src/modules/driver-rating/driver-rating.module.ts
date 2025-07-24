import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DriverRating } from './entities/driver-rating.entity';
import { Driver } from '../driver/entities/driver.entity';
import { Order } from '../order/entities/order.entity';
import { Customer } from '../customer/entities/customer.entity';
import { DriverRatingService } from './driver-rating.service';
import { DriverRatingController } from './driver-rating.controller';
import { Order } from '../order/entities/order.entity';

@Module({
<<<<<<< Updated upstream
  imports: [TypeOrmModule.forFeature([DriverRating, Order])],
=======
  imports: [TypeOrmModule.forFeature([DriverRating, Driver, Order, Customer])],
>>>>>>> Stashed changes
  providers: [DriverRatingService],
  controllers: [DriverRatingController],
  exports: [DriverRatingService],
})
export class DriverRatingModule {} 