import { Injectable, NotFoundException, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from './entities/order.entity';
import { Delivery } from '../delivery/entities/delivery.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderStatus } from '../../common/enums/order-status.enum';
import { DeliveryType } from '../../common/enums/delivery-type.enum';
import { PaymentType } from '../../common/enums/payment-type.enum';
import { CustomerService } from '../customer/customer.service';
import { DriverService } from '../driver/driver.service';
import { DeliveryStatus } from '../../common/enums/delivery-status.enum';
import { CreateDriverInitiatedOrderDto } from './dto/create-driver-initiated-order.dto';
import { TripType } from '../../common/enums/trip-type.enum';
import { OrderFilterDto } from './dto/order-filter.dto';
import { UpdatePaymentTypeDto } from './dto/update-payment-type.dto';
import { DriverStatus } from '../../common/enums/driver-status.enum';
import { CreateSelfOrderDto } from './dto/create-self-order.dto';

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

    const order = this.orderRepository.create({
      ...createOrderDto,
      customerId,
      amount: 0, // Placeholder for amount calculation
      finalAmount: 0, // Placeholder for final amount calculation
      estimatedDistance: 0, // Placeholder for estimated distance calculation
      estimatedDuration: 0, // Placeholder for estimated duration calculation
      status: OrderStatus.PENDING,
      isDriverInitiated: false, // Explicitly set for customer orders
    });

    // Populate sender information (customer details from JWT token)
    order.senderName = customer.fullName;
    order.senderPhone = customer.phoneNumber;
    order.senderEmail = customer.email;
    order.senderAddress = createOrderDto.pickupAddress; // Sender address is the pickup address

    // Populate receiver information
    if (createOrderDto.tripType === TripType.MULTI_DESTINATION) {
      // For multi-destination trips, receiver info comes from destinations array
      // We'll use the first destination as the main delivery point
      if (createOrderDto.destinations && createOrderDto.destinations.length > 0) {
        const firstDestination = createOrderDto.destinations[0];
        order.receiverName = firstDestination.recipient.fullName;
        order.receiverPhone = firstDestination.recipient.phoneNumber;
        order.receiverEmail = firstDestination.recipient.email;
        order.receiverAddress = firstDestination.address;
      }
    } else if (createOrderDto.isOrderForOthers || createOrderDto.tripType !== TripType.ONE_WAY) {
      if (!createOrderDto.deliveryRecipient) {
        // This should be caught by DTO validation, but as a fallback
        throw new BadRequestException('Delivery recipient details are required for this order type.');
      }
      order.receiverName = createOrderDto.deliveryRecipient.fullName;
      order.receiverPhone = createOrderDto.deliveryRecipient.phoneNumber;
      order.receiverEmail = createOrderDto.deliveryRecipient.email;
      order.receiverAddress = createOrderDto.deliveryAddress;
    } else {
      // For ONE_WAY trip for self, receiver is the customer themselves
      order.receiverName = customer.fullName;
      order.receiverPhone = customer.phoneNumber;
      order.receiverEmail = customer.email;
      order.receiverAddress = createOrderDto.deliveryAddress;
    }

    // Calculate estimated distance and duration based on trip type
    let totalDistance = 0;
    if (createOrderDto.tripType === TripType.ONE_WAY) {
      totalDistance = this.calculateDistance(
        createOrderDto.pickupLatitude,
        createOrderDto.pickupLongitude,
        createOrderDto.deliveryLatitude,
        createOrderDto.deliveryLongitude,
      );
    } else if (createOrderDto.tripType === TripType.ROUND_TRIP) {
      totalDistance = this.calculateDistance(
        createOrderDto.pickupLatitude,
        createOrderDto.pickupLongitude,
        createOrderDto.deliveryLatitude,
        createOrderDto.deliveryLongitude,
      ) * 2; // For a simple round trip, double the one-way distance
    } else if (createOrderDto.tripType === TripType.MULTI_DESTINATION) {
      // Start with distance from pickup to first delivery address
      totalDistance += this.calculateDistance(
        createOrderDto.pickupLatitude,
        createOrderDto.pickupLongitude,
        createOrderDto.deliveryLatitude,
        createOrderDto.deliveryLongitude,
      );

      let lastLat = createOrderDto.deliveryLatitude;
      let lastLng = createOrderDto.deliveryLongitude;

      // Sort destinations by order to ensure correct path calculation
      const sortedDestinations = [...(createOrderDto.destinations || [])].sort((a, b) => {
        // Since we removed order field, we'll use array index
        return 0; // Keep original order
      });

      for (const dest of sortedDestinations) {
        totalDistance += this.calculateDistance(
          lastLat,
          lastLng,
          dest.latitude,
          dest.longitude,
        );
        lastLat = dest.latitude;
        lastLng = dest.longitude;
      }
    }

    // Calculate amount based on total distance and delivery type
    const amount = this.calculateOrderAmount(totalDistance, createOrderDto.deliveryType);

    order.amount = amount;
    order.finalAmount = amount; // Will be updated if promo code is applied
    order.estimatedDistance = totalDistance;
    order.estimatedDuration = Math.round(totalDistance * 3); // Rough estimate: 3 minutes per km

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

  async createDriverInitiatedOrder(driverId: string, createDriverInitiatedOrderDto: CreateDriverInitiatedOrderDto) {
    let customer;
    
    // If customerId is provided, find the customer
    if (createDriverInitiatedOrderDto.customerId) {
      customer = await this.customerService.findOne(createDriverInitiatedOrderDto.customerId);
      if (!customer) {
        throw new NotFoundException('Customer not found');
      }
    } else {
      // Create a new customer based on sender information
      customer = await this.customerService.create({
        phoneNumber: createDriverInitiatedOrderDto.senderPhone,
        fullName: createDriverInitiatedOrderDto.senderName,
        email: createDriverInitiatedOrderDto.senderEmail,
        address: createDriverInitiatedOrderDto.senderAddress,
        isPhoneVerified: true,
        isProfileComplete: true,
      });
    }

    const driver = await this.driverService.findById(driverId);
    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    // Check if driver is approved
    if (driver.approvalStatus !== DriverStatus.APPROVED) {
      throw new BadRequestException('Driver must be approved before creating orders');
    }

    // Check if driver is active
    if (!driver.isActive) {
      throw new BadRequestException('Driver account is not active');
    }

    // Calculate distance and amount based on provided data
    let totalDistance = 0;
    if (createDriverInitiatedOrderDto.tripType === TripType.ONE_WAY) {
      totalDistance = this.calculateDistance(
        createDriverInitiatedOrderDto.pickupLatitude,
        createDriverInitiatedOrderDto.pickupLongitude,
        createDriverInitiatedOrderDto.deliveryLatitude,
        createDriverInitiatedOrderDto.deliveryLongitude
      );
    } else if (createDriverInitiatedOrderDto.tripType === TripType.ROUND_TRIP) {
      totalDistance = this.calculateDistance(
        createDriverInitiatedOrderDto.pickupLatitude,
        createDriverInitiatedOrderDto.pickupLongitude,
        createDriverInitiatedOrderDto.deliveryLatitude,
        createDriverInitiatedOrderDto.deliveryLongitude
      ) * 2; // For a simple round trip, double the one-way distance
    } else if (createDriverInitiatedOrderDto.tripType === TripType.MULTI_DESTINATION) {
      // Start with distance from pickup to first delivery address
      totalDistance += this.calculateDistance(
        createDriverInitiatedOrderDto.pickupLatitude,
        createDriverInitiatedOrderDto.pickupLongitude,
        createDriverInitiatedOrderDto.deliveryLatitude,
        createDriverInitiatedOrderDto.deliveryLongitude,
      );

      let lastLat = createDriverInitiatedOrderDto.deliveryLatitude;
      let lastLng = createDriverInitiatedOrderDto.deliveryLongitude;

      // Sort destinations by order to ensure correct path calculation
      const sortedDestinations = [...(createDriverInitiatedOrderDto.destinations || [])].sort((a, b) => {
        // Since we removed order field, we'll use array index
        return 0; // Keep original order
      });

      for (const dest of sortedDestinations) {
        totalDistance += this.calculateDistance(
          lastLat,
          lastLng,
          dest.latitude,
          dest.longitude,
        );
        lastLat = dest.latitude;
        lastLng = dest.longitude;
      }
    }

    const amount = this.calculateOrderAmount(totalDistance, createDriverInitiatedOrderDto.deliveryType);

    const order = this.orderRepository.create({
      ...createDriverInitiatedOrderDto,
      customerId: customer.id,
      driverId,
      amount,
      finalAmount: amount,
      estimatedDistance: totalDistance,
      estimatedDuration: Math.round(totalDistance * 3),
      status: OrderStatus.PENDING,
      isDriverInitiated: true,
      isOrderForOthers: createDriverInitiatedOrderDto.isOrderForOthers,
      // Manually provided sender and receiver info for driver-initiated orders
      senderName: createDriverInitiatedOrderDto.senderName,
      senderPhone: createDriverInitiatedOrderDto.senderPhone,
      senderEmail: createDriverInitiatedOrderDto.senderEmail,
      senderAddress: createDriverInitiatedOrderDto.senderAddress,
      // For multi-destination trips, receiver info comes from destinations array
      // For isOrderForOthers=false, receiver is the same as sender
      // For isOrderForOthers=true, use provided receiver info
      receiverName: createDriverInitiatedOrderDto.tripType === TripType.MULTI_DESTINATION 
        ? (createDriverInitiatedOrderDto.destinations && createDriverInitiatedOrderDto.destinations.length > 0 
            ? createDriverInitiatedOrderDto.destinations[0].recipient.fullName 
            : undefined)
        : createDriverInitiatedOrderDto.isOrderForOthers 
          ? createDriverInitiatedOrderDto.receiverName 
          : createDriverInitiatedOrderDto.senderName,
      receiverPhone: createDriverInitiatedOrderDto.tripType === TripType.MULTI_DESTINATION 
        ? (createDriverInitiatedOrderDto.destinations && createDriverInitiatedOrderDto.destinations.length > 0 
            ? createDriverInitiatedOrderDto.destinations[0].recipient.phoneNumber 
            : undefined)
        : createDriverInitiatedOrderDto.isOrderForOthers 
          ? createDriverInitiatedOrderDto.receiverPhone 
          : createDriverInitiatedOrderDto.senderPhone,
      receiverEmail: createDriverInitiatedOrderDto.tripType === TripType.MULTI_DESTINATION 
        ? (createDriverInitiatedOrderDto.destinations && createDriverInitiatedOrderDto.destinations.length > 0 
            ? createDriverInitiatedOrderDto.destinations[0].recipient.email 
            : undefined)
        : createDriverInitiatedOrderDto.isOrderForOthers 
          ? createDriverInitiatedOrderDto.receiverEmail 
          : createDriverInitiatedOrderDto.senderEmail,
      receiverAddress: createDriverInitiatedOrderDto.tripType === TripType.MULTI_DESTINATION 
        ? (createDriverInitiatedOrderDto.destinations && createDriverInitiatedOrderDto.destinations.length > 0 
            ? createDriverInitiatedOrderDto.destinations[0].address 
            : undefined)
        : createDriverInitiatedOrderDto.isOrderForOthers 
          ? createDriverInitiatedOrderDto.receiverAddress 
          : createDriverInitiatedOrderDto.senderAddress,
    });

    await this.orderRepository.save(order);
    return order;
  }

  async getCustomerOrders(customerId: string, filterDto: OrderFilterDto) {
    const { status, page = 1, limit = 10, deliveryType, tripType, search } = filterDto;

    const query = this.orderRepository
      .createQueryBuilder('order')
      .where('order.customerId = :customerId', { customerId })
      .leftJoinAndSelect('order.customer', 'customer')
      .leftJoinAndSelect('order.delivery', 'delivery')
      .leftJoinAndSelect('delivery.driver', 'driver')
      .orderBy('order.createdAt', 'DESC');

    if (status) {
      query.andWhere('order.status = :status', { status });
    }

    if (deliveryType) {
      query.andWhere('order.deliveryType = :deliveryType', { deliveryType });
    }

    if (tripType) {
      query.andWhere('order.tripType = :tripType', { tripType });
    }

    if (search) {
      query.andWhere(
        '(order.pickupAddress ILIKE :search OR order.deliveryAddress ILIKE :search OR order.receiverName ILIKE :search)',
        { search: `%${search}%` },
      );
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

    if (status) {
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

  async getDriverOrders(driverId: string, filterDto: OrderFilterDto) {
    const { status, page = 1, limit = 10, deliveryType, tripType, search } = filterDto;

    const query = this.orderRepository
      .createQueryBuilder('order')
      .innerJoin('order.delivery', 'delivery', 'delivery.driverId = :driverId', { driverId })
      .leftJoinAndSelect('order.customer', 'customer')
      .leftJoinAndSelect('order.delivery', 'deliveryDetails')
      .leftJoinAndSelect('deliveryDetails.driver', 'driver')
      .orderBy('order.createdAt', 'DESC');

    if (status) {
      query.andWhere('order.status = :status', { status });
    }

    if (deliveryType) {
      query.andWhere('order.deliveryType = :deliveryType', { deliveryType });
    }

    if (tripType) {
      query.andWhere('order.tripType = :tripType', { tripType });
    }

    if (search) {
      query.andWhere(
        '(order.pickupAddress ILIKE :search OR order.deliveryAddress ILIKE :search OR order.receiverName ILIKE :search)',
        { search: `%${search}%` },
      );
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

  async cancelOrder(orderId: string, customerId: string, cancellationReason?: string) {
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
    order.cancellationReason = cancellationReason;
    order.cancelledAt = new Date();
    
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

    // Check if driver is approved
    if (driver.approvalStatus !== DriverStatus.APPROVED) {
      throw new BadRequestException('Driver must be approved before accepting orders');
    }

    // Check if driver is active
    if (!driver.isActive) {
      throw new BadRequestException('Driver account is not active');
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

    // Check if driver is approved
    if (driver.approvalStatus !== DriverStatus.APPROVED) {
      throw new BadRequestException('Driver must be approved before viewing nearby orders');
    }

    // Check if driver is active
    if (!driver.isActive) {
      throw new BadRequestException('Driver account is not active');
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

  /**
   * Update payment type for an order
   */
  async updatePaymentType(orderId: string, customerId: string, updatePaymentTypeDto: UpdatePaymentTypeDto) {
    const order = await this.orderRepository.findOne({
      where: { id: orderId, customerId },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Check if order can be updated (not delivered or cancelled)
    if (order.status === OrderStatus.DELIVERED || order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException('Cannot update payment type for delivered or cancelled orders');
    }

    // Update payment type
    order.paymentType = updatePaymentTypeDto.paymentType;

    // Add payment reference if provided
    if (updatePaymentTypeDto.paymentReference) {
      order.paymentReference = updatePaymentTypeDto.paymentReference;
    }

    // Add transaction ID if provided
    if (updatePaymentTypeDto.transactionId) {
      order.transactionId = updatePaymentTypeDto.transactionId;
    }

    // Add payment notes if provided
    if (updatePaymentTypeDto.paymentNotes) {
      order.paymentNotes = updatePaymentTypeDto.paymentNotes;
    }

    await this.orderRepository.save(order);
    return order;
  }

  /**
   * Get orders by payment type
   */
  async getOrdersByPaymentType(paymentType: PaymentType, filterDto?: OrderFilterDto) {
    const query = this.orderRepository
      .createQueryBuilder('order')
      .where('order.paymentType = :paymentType', { paymentType })
      .leftJoinAndSelect('order.customer', 'customer')
      .leftJoinAndSelect('order.driver', 'driver')
      .leftJoinAndSelect('order.delivery', 'delivery')
      .orderBy('order.createdAt', 'DESC');

    if (filterDto) {
      if (filterDto.status) {
        query.andWhere('order.status = :status', { status: filterDto.status });
      }
      if (filterDto.deliveryType) {
        query.andWhere('order.deliveryType = :deliveryType', { deliveryType: filterDto.deliveryType });
      }
      if (filterDto.tripType) {
        query.andWhere('order.tripType = :tripType', { tripType: filterDto.tripType });
      }
      if (filterDto.search) {
        query.andWhere(
          '(order.pickupAddress ILIKE :search OR order.deliveryAddress ILIKE :search OR order.receiverName ILIKE :search)',
          { search: `%${filterDto.search}%` },
        );
      }
    }

    const [orders, total] = await query
      .skip((filterDto?.page - 1) * (filterDto?.limit || 10))
      .take(filterDto?.limit || 10)
      .getManyAndCount();

    return {
      orders,
      pagination: {
        total,
        page: filterDto?.page || 1,
        limit: filterDto?.limit || 10,
        totalPages: Math.ceil(total / (filterDto?.limit || 10)),
      },
    };
  }

  /**
   * Get payment statistics
   */
  async getPaymentStatistics() {
    const paymentStats = await this.orderRepository
      .createQueryBuilder('order')
      .select('order.paymentType', 'paymentType')
      .addSelect('COUNT(*)', 'count')
      .addSelect('SUM(order.finalAmount)', 'totalAmount')
      .groupBy('order.paymentType')
      .getRawMany();

    const totalOrders = await this.orderRepository.count();
    const totalAmount = await this.orderRepository
      .createQueryBuilder('order')
      .select('SUM(order.finalAmount)', 'total')
      .getRawOne();

    return {
      paymentStats,
      totalOrders,
      totalAmount: totalAmount.total || 0,
    };
  }

  /**
   * Complete order (called by driver after delivery)
   */
  async completeOrder(orderId: string, driverId: string) {
    const order = await this.orderRepository.findOne({
      where: { id: orderId },
      relations: ['delivery'],
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (!order.delivery || order.delivery.driverId !== driverId) {
      throw new BadRequestException('Order is not assigned to this driver');
    }

    if (order.status !== OrderStatus.IN_TRANSIT && order.status !== OrderStatus.PICKED_UP) {
      throw new BadRequestException('Order must be in transit or picked up to be completed');
    }

    // Update order status to DELIVERED
    order.status = OrderStatus.DELIVERED;
    order.completedAt = new Date();

    // Update delivery status to COMPLETED
    if (order.delivery) {
      order.delivery.status = DeliveryStatus.COMPLETED;
      order.delivery.isCompleted = true;
      order.delivery.dropoffTime = new Date();
      await this.deliveryRepository.save(order.delivery);
    }

    await this.orderRepository.save(order);

    return {
      message: 'Order completed successfully',
      order: {
        id: order.id,
        status: order.status,
        completedAt: order.completedAt,
        delivery: order.delivery,
      },
    };
  }

  /**
   * Rate delivery (called by customer after delivery)
   */
  async rateDelivery(orderId: string, customerId: string, rating: number, feedback?: string) {
    const order = await this.orderRepository.findOne({
      where: { id: orderId, customerId },
      relations: ['delivery', 'driver'],
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status !== OrderStatus.DELIVERED) {
      throw new BadRequestException('Order must be delivered before rating');
    }

    if (order.customerRating) {
      throw new BadRequestException('Order has already been rated');
    }

    if (rating < 1 || rating > 5) {
      throw new BadRequestException('Rating must be between 1 and 5');
    }

    // Update order with rating and feedback
    order.customerRating = rating;
    order.customerFeedback = feedback;
    order.ratedAt = new Date();

    await this.orderRepository.save(order);

    // Update driver's average rating if driver exists
    if (order.driverId) {
      await this.updateDriverAverageRating(order.driverId);
    }

    return {
      message: 'Delivery rated successfully',
      order: {
        id: order.id,
        customerRating: order.customerRating,
        customerFeedback: order.customerFeedback,
        ratedAt: order.ratedAt,
      },
    };
  }

  /**
   * Update driver's average rating
   */
  private async updateDriverAverageRating(driverId: string) {
    const ratingStats = await this.orderRepository
      .createQueryBuilder('order')
      .select('AVG(order.customerRating)', 'averageRating')
      .addSelect('COUNT(order.customerRating)', 'totalRatings')
      .where('order.driverId = :driverId', { driverId })
      .andWhere('order.customerRating IS NOT NULL')
      .getRawOne();

    const averageRating = ratingStats.averageRating ? parseFloat(ratingStats.averageRating) : 0;
    const totalRatings = parseInt(ratingStats.totalRatings) || 0;

    // Update driver's rating in driver table
    await this.driverService.updateDriverRating(driverId, averageRating, totalRatings);
  }

  /**
   * Get order completion statistics
   */
  async getOrderCompletionStats() {
    const stats = await this.orderRepository
      .createQueryBuilder('order')
      .select('order.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('order.status')
      .getRawMany();

    const totalOrders = await this.orderRepository.count();
    const completedOrders = await this.orderRepository.count({
      where: { status: OrderStatus.DELIVERED },
    });

    const averageRating = await this.orderRepository
      .createQueryBuilder('order')
      .select('AVG(order.customerRating)', 'average')
      .where('order.customerRating IS NOT NULL')
      .getRawOne();

    return {
      statusBreakdown: stats,
      totalOrders,
      completedOrders,
      completionRate: totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0,
      averageRating: averageRating.average ? parseFloat(averageRating.average) : 0,
    };
  }


  async createOrderWithDriverSelection(
    customerId: string,
    createOrderDto: CreateOrderDto,
    selectedDriverId: string
  ) {
    const customer = await this.customerService.findOne(customerId);
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    // Verify the selected driver is available
    const driver = await this.driverService.findById(selectedDriverId);
    if (!driver) {
      throw new NotFoundException('Selected driver not found');
    }

    if (!driver.isOnline || !driver.isAvailable) {
      throw new BadRequestException('Selected driver is not available');
    }

    // Check if driver is within 1km radius
    const distance = this.calculateDistance(
      createOrderDto.pickupLatitude,
      createOrderDto.pickupLongitude,
      driver.latitude,
      driver.longitude
    );

    if (distance > 1) {
      throw new BadRequestException('Selected driver is not within 1km radius');
    }

    // Create the order
    const order = await this.createOrder(customerId, createOrderDto);

    // Automatically assign the selected driver
    const assignedOrder = await this.assignDriver(order.id, selectedDriverId);

    return {
      order: assignedOrder,
      assignedDriver: {
        id: driver.id,
        fullName: driver.fullName,
        phoneNumber: driver.phoneNumber,
        averageRating: driver.averageRating,
        estimatedArrivalTime: Math.round(distance * 3), // 3 minutes per km
      },
      message: 'Order created and assigned to selected driver'
    };
  }

  async createSelfOrder(customerId: string, dto: CreateSelfOrderDto) {
    const customer = await this.customerService.findOne(customerId);
    if (!customer) throw new NotFoundException('Customer not found');

    // Calculate distance in kilometers
    let totalDistance = 0;
    if (dto.tripType === TripType.ONE_WAY) {
      totalDistance = this.calculateDistance(
        dto.pickupLatitude,
        dto.pickupLongitude,
        dto.deliveryLatitude,
        dto.deliveryLongitude,
      );
    } else if (dto.tripType === TripType.ROUND_TRIP) {
      totalDistance = this.calculateDistance(
        dto.pickupLatitude,
        dto.pickupLongitude,
        dto.deliveryLatitude,
        dto.deliveryLongitude,
      ) * 2;
    } else if (dto.tripType === TripType.MULTI_DESTINATION) {
      totalDistance += this.calculateDistance(
        dto.pickupLatitude,
        dto.pickupLongitude,
        dto.deliveryLatitude,
        dto.deliveryLongitude,
      );
      // No destinations array in self order, so just use pickup and delivery
    }

    // Set distance in DTO (for response)
    dto.distance = totalDistance;

    // Price calculation settings (could be loaded from DB/config in future)
    const BASE_RATE = 50; // base price in your currency
    const PER_KM_RATE = 10; // price per kilometer
    let amount = BASE_RATE + (totalDistance * PER_KM_RATE);

    // Discount logic
    let discount = 0;
    // 10% off for distances over 20km
    if (totalDistance > 20) {
      discount += amount * 0.10;
    }
    // 5% off for ROUND_TRIP
    if (dto.tripType === TripType.ROUND_TRIP) {
      discount += amount * 0.05;
    }
    // Ensure discount does not exceed amount
    if (discount > amount) discount = amount;
    const finalAmount = amount - discount;

    const order = this.orderRepository.create({
      ...dto,
      customerId,
      amount,
      finalAmount,
      discount,
      estimatedDistance: totalDistance,
      estimatedDuration: Math.round(totalDistance * 3),
      status: OrderStatus.PENDING,
      isDriverInitiated: false,
      isOrderForOthers: false,
      senderName: customer.fullName,
      senderPhone: customer.phoneNumber,
      senderEmail: customer.email,
      senderAddress: dto.pickupAddress,
      receiverName: customer.fullName,
      receiverPhone: customer.phoneNumber,
      receiverEmail: customer.email,
      receiverAddress: dto.deliveryAddress,
    });

    await this.orderRepository.save(order);
    return order;
  }
}
