import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DriverRating } from './entities/driver-rating.entity';
import { DriverRatingService } from './driver-rating.service';
import { DriverRatingController } from './driver-rating.controller';
import { Order } from '../order/entities/order.entity';

@Module({
  imports: [TypeOrmModule.forFeature([DriverRating, Order])],
  providers: [DriverRatingService],
  controllers: [DriverRatingController],
  exports: [DriverRatingService],
})
export class DriverRatingModule {} 