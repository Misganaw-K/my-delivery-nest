import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DriverRating } from './entities/driver-rating.entity';
import { CreateDriverRatingDto } from './dto/create-driver-rating.dto';
import { Order } from '../order/entities/order.entity';
import { OrderStatus } from '../../common/enums/order-status.enum';

@Injectable()
export class DriverRatingService {
  constructor(
    @InjectRepository(DriverRating)
    private readonly driverRatingRepository: Repository<DriverRating>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
  ) {}

  async create(driverId: string, customerId: string, dto: CreateDriverRatingDto) {
    // Prevent duplicate rating for the same order by the same customer
    const exists = await this.driverRatingRepository.findOne({ where: { driverId, customerId, orderId: dto.orderId } });
    if (exists) throw new BadRequestException('You have already rated this driver for this order.');

    // Check if order is completed
    const order = await this.orderRepository.findOne({ where: { id: dto.orderId } });
    if (!order || order.status !== OrderStatus.DELIVERED) {
      throw new BadRequestException('You can only rate a driver after the order is completed.');
    }
    // Ensure the customer owns the order
    if (order.customerId !== customerId) {
      throw new BadRequestException('You can only rate drivers for your own orders.');
    }

    const rating = this.driverRatingRepository.create({
      driverId,
      customerId,
      orderId: dto.orderId,
      rating: dto.rating,
      feedback: dto.feedback,
    });
    return this.driverRatingRepository.save(rating);
  }

  async getDriverRatings(driverId: string) {
    return this.driverRatingRepository.find({ where: { driverId }, order: { createdAt: 'DESC' } });
  }

  async getDriverAverageRating(driverId: string) {
    const { avg } = await this.driverRatingRepository
      .createQueryBuilder('r')
      .select('AVG(r.rating)', 'avg')
      .where('r.driverId = :driverId', { driverId })
      .getRawOne();
    return { driverId, averageRating: avg ? parseFloat(avg) : 0 };
  }
} 