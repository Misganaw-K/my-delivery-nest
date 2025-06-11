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
import { DeliveryStatus } from '../../common/enums/delivery-status.enum';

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

    // Calculate additional distances if there are multiple destinations
    let totalDistance = estimatedDistance;
    if (createOrderDto.additionalDestinations && createOrderDto.additionalDestinations.length > 0) {
      let lastLat = createOrderDto.deliveryLatitude;
      let lastLng = createOrderDto.deliveryLongitude;

      // Sort destinations by order
      const sortedDestinations = [...createOrderDto.additionalDestinations].sort((a, b) => a.order - b.order);

      for (const dest of sortedDestinations) {
        const segmentDistance = this.calculateDistance(
          lastLat,
          lastLng,
          dest.latitude,
          dest.longitude,
        );
        totalDistance += segmentDistance;
        lastLat = dest.latitude;
        lastLng = dest.longitude;
      }

      // If it's a round trip, add return distance
      if (createOrderDto.tripType === 'ROUND_TRIP') {
        const returnDistance = this.calculateDistance(
          lastLat,
          lastLng,
          createOrderDto.pickupLatitude,
          createOrderDto.pickupLongitude,
        );
        totalDistance += returnDistance;
      }
    } else if (createOrderDto.tripType === 'ROUND_TRIP') {
      // For simple round trip without additional destinations
      totalDistance *= 2;
    }

    // Calculate amount based on total distance and delivery type
    const amount = this.calculateOrderAmount(totalDistance, createOrderDto.deliveryType);

    const order = this.orderRepository.create({
      ...createOrderDto,
      customerId,
      amount,
      finalAmount: amount, // Will be updated if promo code is applied
      estimatedDistance: totalDistance,
      estimatedDuration: Math.round(totalDistance * 3), // Rough estimate: 3 minutes per km
      status: OrderStatus.PENDING,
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
      .leftJoinAndSelect('order.customer', 'customer')
      .leftJoinAndSelect('order.delivery', 'delivery')
      .leftJoinAndSelect('delivery.driver', 'driver')
      .orderBy('order.createdAt', 'DESC');

    if (status && status !== 'ALL') {
      query.andWhere('order.status = :status', { status });
    }

    const [orders, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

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
      .leftJoinAndSelect('order.customer', 'customer')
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

  async getAllOrders(filterDto: any) {
    const { status, startDate, endDate, page = 1, limit = 10 } = filterDto;

    const query = this.orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.customer', 'customer')
      .leftJoinAndSelect('order.delivery', 'delivery')
      .leftJoinAndSelect('delivery.driver', 'driver')
      .orderBy('order.createdAt', 'DESC');

    if (status && status !== 'ALL') {
      query.andWhere('order.status = :status', { status });
    }

    if (startDate) {
      query.andWhere('order.createdAt >= :startDate', { startDate: new Date(startDate) });
    }

    if (endDate) {
      query.andWhere('order.createdAt <= :endDate', { endDate: new Date(endDate) });
    }

    const [orders, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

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

  async getDriverOrders(driverId: string, filterDto: any) {
    const { status, page = 1, limit = 10 } = filterDto;

    const query = this.orderRepository
      .createQueryBuilder('order')
      .innerJoin('order.delivery', 'delivery', 'delivery.driverId = :driverId', { driverId })
      .leftJoinAndSelect('order.customer', 'customer')
      .leftJoinAndSelect('order.delivery', 'deliveryDetails')
      .leftJoinAndSelect('deliveryDetails.driver', 'driver')
      .orderBy('order.createdAt', 'DESC');

    if (status && status !== 'ALL') {
      query.andWhere('order.status = :status', { status });
    }

    const [orders, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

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
      status: DeliveryStatus.ACCEPTED,
      pickupLatitude: order.pickupLatitude,
      pickupLongitude: order.pickupLongitude,
      dropoffLatitude: order.deliveryLatitude,
      dropoffLongitude: order.deliveryLongitude,
      destinationProgress: [],
      isReturnTrip: false,
      driverEarnings: this.calculateDriverEarnings(order.finalAmount),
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

  async assignDriver(orderId: string, driverId: string): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id: orderId }
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    const driver = await this.driverService.findById(driverId);

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException('Order is not in pending state');
    }

    order.driverId = driverId;
    order.status = OrderStatus.ACCEPTED;
    await this.orderRepository.save(order);

    // Create delivery record
    await this.deliveryRepository.save(
      this.deliveryRepository.create({
        orderId,
        driverId,
        status: DeliveryStatus.PENDING,
        pickupLatitude: order.pickupLatitude,
        pickupLongitude: order.pickupLongitude,
        dropoffLatitude: order.deliveryLatitude,
        dropoffLongitude: order.deliveryLongitude,
        destinationProgress: [],
        isReturnTrip: false,
      })
    );

    return order;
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

  private calculateDriverEarnings(amount: number): number {
    // Implement the logic to calculate driver earnings based on the order amount
    // This is a placeholder and should be replaced with the actual implementation
    return amount * 0.8; // Placeholder calculation
  }
}
