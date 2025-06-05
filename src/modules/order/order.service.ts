import { Injectable, NotFoundException, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from './entities/order.entity';
import { Delivery } from '../delivery/entities/delivery.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderStatus } from '../../common/enums/order-status.enum';
import { DeliveryType } from '../../common/enums/delivery-type.enum';
import { CustomerService } from '../customer/customer.service';
import { DriverService } from '../driver/driver.service';

@Injectable()
export class OrderService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(Delivery)
    private readonly deliveryRepository: Repository<Delivery>,
    private readonly customerService: CustomerService,
    private readonly driverService: DriverService,
  ) {}

  async createOrder(customerId: string, createOrderDto: CreateOrderDto) {
    const customer = await this.customerService.findOne(customerId);
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    // Calculate estimated distance and duration
    const estimatedDistance = this.calculateDistance(
      createOrderDto.pickupLatitude,
      createOrderDto.pickupLongitude,
      createOrderDto.deliveryLatitude,
      createOrderDto.deliveryLongitude,
    );

    // Calculate amount based on distance and delivery type
    const amount = this.calculateOrderAmount(estimatedDistance, createOrderDto.deliveryType);

    const order = this.orderRepository.create({
      ...createOrderDto,
      customerId,
      amount,
      finalAmount: amount, // Will be updated if promo code is applied
      estimatedDistance,
      estimatedDuration: Math.round(estimatedDistance * 3), // Rough estimate: 3 minutes per km
      status: OrderStatus.PENDING, // Order is immediately available for drivers
    });

    // Apply promo code if provided
    if (createOrderDto.promoCode) {
      // TODO: Implement promo code logic
      // const discount = await this.promoCodeService.applyPromoCode(createOrderDto.promoCode, amount);
      // order.discount = discount;
      // order.finalAmount = amount - discount;
    }

    await this.orderRepository.save(order);
    return order;
  }

  async getCustomerOrders(customerId: string, filterDto: any) {
    const { status, page = 1, limit = 10 } = filterDto;

    const query = this.orderRepository
      .createQueryBuilder('order')
      .where('order.customerId = :customerId', { customerId })
      .leftJoinAndSelect('order.delivery', 'delivery')
      .leftJoinAndSelect('delivery.driver', 'driver')
      .orderBy('order.createdAt', 'DESC');

    if (status) {
      query.andWhere('order.status = :status', { status });
    }

    query.skip((page - 1) * limit).take(limit);

    const [orders, total] = await query.getManyAndCount();

    return {
      orders,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getOrderById(orderId: string, userId: string) {
    const order = await this.orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.delivery', 'delivery')
      .leftJoinAndSelect('delivery.driver', 'driver')
      .where('order.id = :orderId', { orderId })
      .andWhere('(order.customerId = :userId OR delivery.driverId = :userId)', { userId })
      .getOne();

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  async cancelOrder(orderId: string, customerId: string) {
    const order = await this.orderRepository.findOne({
      where: { id: orderId, customerId },
      relations: ['delivery'],
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status !== OrderStatus.PENDING && order.status !== OrderStatus.CONFIRMED) {
      throw new BadRequestException('Cannot cancel order in current status');
    }

    if (order.delivery) {
      throw new BadRequestException('Cannot cancel order that has been accepted by a driver');
    }

    order.status = OrderStatus.CANCELLED;
    return this.orderRepository.save(order);
  }

  async acceptOrder(orderId: string, driverId: string) {
    const order = await this.orderRepository.findOne({
      where: { id: orderId },
      relations: ['delivery'],
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status !== OrderStatus.CONFIRMED) {
      throw new BadRequestException('Order is not available for acceptance');
    }

    if (order.delivery) {
      throw new BadRequestException('Order has already been accepted by another driver');
    }

    const driver = await this.driverService.findById(driverId);
    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    // Create delivery record
    const delivery = this.deliveryRepository.create({
      orderId,
      driverId,
      acceptedAt: new Date(),
    });

    await this.deliveryRepository.save(delivery);

    // Update order status
    order.status = OrderStatus.ACCEPTED;
    await this.orderRepository.save(order);

    return { ...order, delivery };
  }

  async getNearbyOrders(driverId: string, latitude: number, longitude: number, radius: number) {
    const driver = await this.driverService.findById(driverId);
    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    const orders = await this.orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.customer', 'customer')
      .where('order.status = :status', { status: OrderStatus.CONFIRMED })
      .getMany();

    // Filter orders within radius
    const nearbyOrders = orders.filter(order => {
      const distance = this.calculateDistance(
        latitude,
        longitude,
        order.pickupLatitude,
        order.pickupLongitude,
      );
      return distance <= radius;
    });

    return nearbyOrders;
  }

  async confirmOrder(orderId: string) {
    const order = await this.orderRepository.findOne({
      where: { id: orderId },
      relations: ['delivery'],
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException('Only pending orders can be confirmed');
    }

    if (order.delivery) {
      throw new BadRequestException('Order has already been assigned to a driver');
    }

    order.status = OrderStatus.CONFIRMED;
    return this.orderRepository.save(order);
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
  }

  private calculateOrderAmount(distance: number, deliveryType: DeliveryType = DeliveryType.STANDARD): number {
    const baseRate = 5; // Base rate in currency units
    const perKmRate = 2; // Rate per kilometer
    
    let amount = baseRate + (distance * perKmRate);
    
    // Apply multiplier based on delivery type
    switch (deliveryType) {
      case DeliveryType.EXPRESS:
        amount *= 1.5;
        break;
      case DeliveryType.SCHEDULED:
        amount *= 1.2;
        break;
      default:
        break;
    }
    
    return Math.round(amount * 100) / 100; // Round to 2 decimal places
  }
}
