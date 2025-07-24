import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DriverRating } from './entities/driver-rating.entity';
import { CreateDriverRatingDto } from './dto/create-driver-rating.dto';
import { Order } from '../order/entities/order.entity';
import { OrderStatus } from '../../common/enums/order-status.enum';
import { Driver } from '../driver/entities/driver.entity';
import { Customer } from '../customer/entities/customer.entity';

@Injectable()
export class DriverRatingService {
  constructor(
    @InjectRepository(DriverRating)
    private readonly driverRatingRepository: Repository<DriverRating>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
  ) {}

  async create(driverId: string, customerId: string, dto: CreateDriverRatingDto) {
    // Check if driver exists
    const driver = await this.driverRepository.findOne({ where: { id: driverId } });
    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    // Prevent duplicate rating for the same order by the same customer
    const exists = await this.driverRatingRepository.findOne({ 
      where: { driverId, customerId, orderId: dto.orderId } 
    });
    if (exists) {
      throw new BadRequestException('You have already rated this driver for this order.');
    }

    // Check if order is completed and belongs to the customer
    const order = await this.orderRepository.findOne({ 
      where: { id: dto.orderId, customerId } 
    });
    if (!order) {
      throw new NotFoundException('Order not found or does not belong to you.');
    }
    if (order.status !== OrderStatus.DELIVERED) {
      throw new BadRequestException('You can only rate a driver after the order is completed.');
    }
    // Ensure the customer owns the order
    if (order.customerId !== customerId) {
      throw new BadRequestException('You can only rate drivers for your own orders.');
    }

    // Check if the order was delivered by the specified driver
    if (order.driverId !== driverId) {
      throw new BadRequestException('This order was not delivered by the specified driver.');
    }

    const rating = this.driverRatingRepository.create({
      driverId,
      customerId,
      orderId: dto.orderId,
      rating: dto.rating,
      feedback: dto.feedback,
    });
    
    const savedRating = await this.driverRatingRepository.save(rating);
    
    // Update driver's average rating
    await this.updateDriverAverageRating(driverId);
    
    return {
      message: 'Driver rated successfully',
      rating: savedRating
    };
  }

  async getDriverRatings(driverId: string, page: number = 1, limit: number = 10) {
    const [ratings, total] = await this.driverRatingRepository.findAndCount({
      where: { driverId },
      relations: ['customer'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      ratings,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getDriverAverageRating(driverId: string) {
    const { avg, count } = await this.driverRatingRepository
      .createQueryBuilder('r')
      .select('AVG(r.rating)', 'avg')
      .addSelect('COUNT(r.id)', 'count')
      .where('r.driverId = :driverId', { driverId })
      .getRawOne();
    
    return { 
      driverId, 
      averageRating: avg ? parseFloat(avg) : 0,
      totalRatings: parseInt(count) || 0
    };
  }

  async getCustomerRatings(customerId: string, page: number = 1, limit: number = 10) {
    const [ratings, total] = await this.driverRatingRepository.findAndCount({
      where: { customerId },
      relations: ['driver', 'order'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      ratings,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getOrderRating(orderId: string) {
    const rating = await this.driverRatingRepository.findOne({
      where: { orderId },
      relations: ['driver', 'customer'],
    });

    if (!rating) {
      throw new NotFoundException('No rating found for this order');
    }

    return rating;
  }

  async updateRating(ratingId: string, customerId: string, dto: CreateDriverRatingDto) {
    const rating = await this.driverRatingRepository.findOne({
      where: { id: ratingId },
      relations: ['order'],
    });

    if (!rating) {
      throw new NotFoundException('Rating not found');
    }

    if (rating.customerId !== customerId) {
      throw new ForbiddenException('You can only update your own ratings');
    }

    // Check if order is still completed
    if (rating.order.status !== OrderStatus.DELIVERED) {
      throw new BadRequestException('Cannot update rating for an order that is not completed.');
    }

    rating.rating = dto.rating;
    rating.feedback = dto.feedback;
    
    const updatedRating = await this.driverRatingRepository.save(rating);
    
    // Update driver's average rating
    await this.updateDriverAverageRating(rating.driverId);
    
    return {
      message: 'Rating updated successfully',
      rating: updatedRating
    };
  }

  async deleteRating(ratingId: string, customerId: string) {
    const rating = await this.driverRatingRepository.findOne({
      where: { id: ratingId },
    });

    if (!rating) {
      throw new NotFoundException('Rating not found');
    }

    if (rating.customerId !== customerId) {
      throw new ForbiddenException('You can only delete your own ratings');
    }

    await this.driverRatingRepository.remove(rating);
    
    // Update driver's average rating
    await this.updateDriverAverageRating(rating.driverId);
    
    return {
      message: 'Rating deleted successfully'
    };
  }

  async getDriverRatingStatistics(driverId: string) {
    // Check if driver exists
    const driver = await this.driverRepository.findOne({ where: { id: driverId } });
    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    const stats = await this.driverRatingRepository
      .createQueryBuilder('r')
      .select('AVG(r.rating)', 'averageRating')
      .addSelect('COUNT(r.id)', 'totalRatings')
      .addSelect('COUNT(CASE WHEN r.rating = 5 THEN 1 END)', 'fiveStar')
      .addSelect('COUNT(CASE WHEN r.rating = 4 THEN 1 END)', 'fourStar')
      .addSelect('COUNT(CASE WHEN r.rating = 3 THEN 1 END)', 'threeStar')
      .addSelect('COUNT(CASE WHEN r.rating = 2 THEN 1 END)', 'twoStar')
      .addSelect('COUNT(CASE WHEN r.rating = 1 THEN 1 END)', 'oneStar')
      .where('r.driverId = :driverId', { driverId })
      .getRawOne();

    const totalRatings = parseInt(stats.totalRatings) || 0;
    const averageRating = stats.averageRating ? parseFloat(stats.averageRating) : 0;

    return {
      driverId,
      averageRating,
      totalRatings,
      ratingDistribution: {
        fiveStar: parseInt(stats.fiveStar) || 0,
        fourStar: parseInt(stats.fourStar) || 0,
        threeStar: parseInt(stats.threeStar) || 0,
        twoStar: parseInt(stats.twoStar) || 0,
        oneStar: parseInt(stats.oneStar) || 0,
      },
      percentageDistribution: totalRatings > 0 ? {
        fiveStar: Math.round((parseInt(stats.fiveStar) || 0) / totalRatings * 100),
        fourStar: Math.round((parseInt(stats.fourStar) || 0) / totalRatings * 100),
        threeStar: Math.round((parseInt(stats.threeStar) || 0) / totalRatings * 100),
        twoStar: Math.round((parseInt(stats.twoStar) || 0) / totalRatings * 100),
        oneStar: Math.round((parseInt(stats.oneStar) || 0) / totalRatings * 100),
      } : {
        fiveStar: 0,
        fourStar: 0,
        threeStar: 0,
        twoStar: 0,
        oneStar: 0,
      }
    };
  }

  async getAllRatings(filters: {
    driverId?: string;
    customerId?: string;
    minRating?: number;
    maxRating?: number;
    page?: number;
    limit?: number;
  }) {
    const { driverId, customerId, minRating, maxRating, page = 1, limit = 10 } = filters;

    const query = this.driverRatingRepository
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.driver', 'driver')
      .leftJoinAndSelect('r.customer', 'customer')
      .leftJoinAndSelect('r.order', 'order');

    if (driverId) {
      query.andWhere('r.driverId = :driverId', { driverId });
    }

    if (customerId) {
      query.andWhere('r.customerId = :customerId', { customerId });
    }

    if (minRating !== undefined) {
      query.andWhere('r.rating >= :minRating', { minRating });
    }

    if (maxRating !== undefined) {
      query.andWhere('r.rating <= :maxRating', { maxRating });
    }

    query.orderBy('r.createdAt', 'DESC');

    const [ratings, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      ratings,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private async updateDriverAverageRating(driverId: string) {
    const { avg, count } = await this.driverRatingRepository
      .createQueryBuilder('r')
      .select('AVG(r.rating)', 'avg')
      .addSelect('COUNT(r.id)', 'count')
      .where('r.driverId = :driverId', { driverId })
      .getRawOne();

    const averageRating = avg ? parseFloat(avg) : 0;
    const totalRatings = parseInt(count) || 0;

    // Update driver's average rating in the driver table
    await this.driverRepository.update(driverId, {
      averageRating,
      totalRatings,
    });
  }
} 