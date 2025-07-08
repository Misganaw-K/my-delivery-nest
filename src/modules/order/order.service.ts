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
import { Vehicle } from '../vehicle/entities/vehicle.entity';

@Injectable()
export class OrderService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(Delivery)
    private readonly deliveryRepository: Repository<Delivery>,
    @InjectRepository(Vehicle)
    private readonly vehicleRepository: Repository<Vehicle>,
    private readonly customerService: CustomerService,
    private readonly driverService: DriverService,
  ) {}

  async createOrder(customerId: string, createOrderDto: CreateOrderDto) {
    const customer = await this.customerService.findOne(customerId);
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }
console.log("order data",createOrderDto)
    const orderBase: any = {
      ...createOrderDto,
      amount: 0, 
      finalAmount: 0, // Placeholder for final amount calculation
      estimatedDistance: 0, 
      estimatedDuration: 0, 
      status: OrderStatus.PENDING,
      isDriverInitiated: false, 
    };

    // Sender info
    orderBase.senderName = customer.fullName;
    orderBase.senderPhone = customer.phoneNumber;
    orderBase.senderAddress = createOrderDto.pickupAddress;

    // Receiver logic
    if (createOrderDto.tripType === TripType.MULTI_DESTINATION) {
      if (!createOrderDto.destinations || createOrderDto.destinations.length === 0) {
        throw new BadRequestException('At least one destination is required for multi-destination orders.');
      }
      createOrderDto.destinations.forEach(dest => {
        if (!dest.status) dest.status = 'PENDING';
        if (!dest.itemCode) dest.itemCode = (Math.floor(1000 + Math.random() * 9000)).toString();
        // Generate itemCode for each item in this destination
        if (dest.items && Array.isArray(dest.items)) {
          dest.items.forEach(item => {
            if (!item.itemCode) item.itemCode = (Math.floor(1000 + Math.random() * 9000)).toString();
            // TODO: Send OTP to dest.recipientPhoneNumber with item.itemCode if needed
          });
        }
        // TODO: Send OTP to dest.recipientPhoneNumber with dest.itemCode
      });
    } else if (createOrderDto.isOrderForOthers) {
      if (!createOrderDto.deliveryRecipient) {
        throw new BadRequestException('deliveryRecipient is required when isOrderForOthers is true.');
      }
      // No receiverName, receiverPhone, receiverAddress
    } else {
      // No receiverName, receiverPhone, receiverAddress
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
      ) * 2;
    } else if (createOrderDto.tripType === TripType.MULTI_DESTINATION) {
      totalDistance += this.calculateDistance(
        createOrderDto.pickupLatitude,
        createOrderDto.pickupLongitude,
        createOrderDto.deliveryLatitude,
        createOrderDto.deliveryLongitude,
      );
      let lastLat = createOrderDto.deliveryLatitude;
      let lastLng = createOrderDto.deliveryLongitude;
      const sortedDestinations = [...(createOrderDto.destinations || [])];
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

    const amount = this.calculateOrderAmount(totalDistance, createOrderDto.deliveryType, createOrderDto.items);
    orderBase.amount = amount;
    orderBase.finalAmount = amount;
    orderBase.estimatedDistance = totalDistance;
    orderBase.estimatedDuration = Math.round(totalDistance * 3);

    if (createOrderDto.promoCode) {
      // TODO: Implement promo code logic
    }

    // For createOrder (customer-initiated)
    const { customerId: orderCustomerId, receiverName, receiverPhone, receiverAddress, ...orderBaseClean } = orderBase;
    const order = this.orderRepository.create(orderBaseClean);
    const orderObj = Array.isArray(order) ? order[0] : order;
    orderObj.customerId = customer.id;
    await this.orderRepository.save(orderObj);
    return orderObj;
  }

  async createDriverInitiatedOrder(driverId: string, createDriverInitiatedOrderDto: CreateDriverInitiatedOrderDto) {
    let customer;
    // Always treat as order for others
    createDriverInitiatedOrderDto.isOrderForOthers = true;

    // Require sender and receiver info
    if (!createDriverInitiatedOrderDto.senderName || !createDriverInitiatedOrderDto.senderPhone || !createDriverInitiatedOrderDto.senderAddress) {
      throw new BadRequestException('Sender info is required');
    }
    if (createDriverInitiatedOrderDto.tripType === TripType.MULTI_DESTINATION) {
      if (!createDriverInitiatedOrderDto.destinations || createDriverInitiatedOrderDto.destinations.length === 0) {
        throw new BadRequestException('At least one destination is required for multi-destination orders.');
      }
      // Set deliveryStatus to PENDING for each destination
      createDriverInitiatedOrderDto.destinations = createDriverInitiatedOrderDto.destinations.map(dest => ({
        ...dest,
        deliveryStatus: dest.deliveryStatus || 'PENDING'
      }));
    } else {
      if (!createDriverInitiatedOrderDto.receiverName || !createDriverInitiatedOrderDto.receiverPhone || !createDriverInitiatedOrderDto.receiverAddress) {
        throw new BadRequestException('Receiver info is required');
      }
    }

    // If customerId is provided, find the customer
    if (createDriverInitiatedOrderDto.customerId) {
      customer = await this.customerService.findOne(createDriverInitiatedOrderDto.customerId);
      if (!customer) {
        throw new NotFoundException('Customer not found');
      }
    } else {
      // First check if a customer already exists with this phone number
      const existingCustomer = await this.customerService.findByPhone(createDriverInitiatedOrderDto.senderPhone);
      if (existingCustomer) {
        customer = existingCustomer;
      } else {
        // Create a new customer based on sender information
        customer = await this.customerService.create({
          phoneNumber: createDriverInitiatedOrderDto.senderPhone,
          fullName: createDriverInitiatedOrderDto.senderName,
          address: createDriverInitiatedOrderDto.senderAddress,
          isPhoneVerified: true,
          isProfileComplete: true,
        });
      }
    }

    const driver = await this.driverService.findById(driverId);
    if (!driver) {
      throw new NotFoundException('Driver not found');
    }
    if (driver.approvalStatus !== DriverStatus.APPROVED) {
      throw new BadRequestException('Driver must be approved before creating orders');
    }
    if (!driver.isActive) {
      throw new BadRequestException('Driver account is not active');
    }

    // Calculate distance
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
      ) * 2;
    } else if (createDriverInitiatedOrderDto.tripType === TripType.MULTI_DESTINATION) {
      totalDistance += this.calculateDistance(
        createDriverInitiatedOrderDto.pickupLatitude,
        createDriverInitiatedOrderDto.pickupLongitude,
        createDriverInitiatedOrderDto.deliveryLatitude,
        createDriverInitiatedOrderDto.deliveryLongitude,
      );
      let lastLat = createDriverInitiatedOrderDto.deliveryLatitude;
      let lastLng = createDriverInitiatedOrderDto.deliveryLongitude;
      const sortedDestinations = [...(createDriverInitiatedOrderDto.destinations || [])];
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

    // Price calculation
    const BASE_RATE = 50;
    const PER_KM_RATE = 10;
    let amount = BASE_RATE + (totalDistance * PER_KM_RATE);
    let discount = 0;
    if (totalDistance > 20) {
      discount += amount * 0.10;
    }
    if (createDriverInitiatedOrderDto.tripType === TripType.ROUND_TRIP) {
      discount += amount * 0.05;
    }
    if (discount > amount) discount = amount;
    const finalAmount = amount - discount;

    const order = this.orderRepository.create({
      paymentType: createDriverInitiatedOrderDto.paymentType,
      isOrderForOthers: true,
      pickupAddress: createDriverInitiatedOrderDto.pickupAddress,
      pickupLatitude: createDriverInitiatedOrderDto.pickupLatitude,
      pickupLongitude: createDriverInitiatedOrderDto.pickupLongitude,
      deliveryAddress: createDriverInitiatedOrderDto.deliveryAddress,
      deliveryLatitude: createDriverInitiatedOrderDto.deliveryLatitude,
      deliveryLongitude: createDriverInitiatedOrderDto.deliveryLongitude,
      deliveryType: createDriverInitiatedOrderDto.deliveryType,
      tripType: createDriverInitiatedOrderDto.tripType,
      itemType: createDriverInitiatedOrderDto.itemType,
      scheduledTime: createDriverInitiatedOrderDto.scheduledDateTime,
      promoCode: createDriverInitiatedOrderDto.promoCode,
      destinations: createDriverInitiatedOrderDto.destinations,
      senderName: createDriverInitiatedOrderDto.senderName,
      senderPhone: createDriverInitiatedOrderDto.senderPhone,
      senderAddress: createDriverInitiatedOrderDto.senderAddress,
      amount,
      finalAmount,
      discount,
      estimatedDistance: totalDistance,
      estimatedDuration: Math.round(totalDistance * 3),
      status: OrderStatus.PENDING,
      isDriverInitiated: true,
      customerId: customer.id,
      driverId,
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

    // First, find the driver by userId (since driverId is actually the user ID from JWT)
    const driver = await this.driverService.findByUserId(driverId);
    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    const query = this.orderRepository
      .createQueryBuilder('order')
      .innerJoin('order.delivery', 'delivery', 'delivery.driverId = :driverId', { driverId: driver.id })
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

    // Find driver by userId (since driverId is actually the user ID from JWT)
    const driver = await this.driverService.findByUserId(driverId);
    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    // Check if driver is online
    if (!driver.isOnline) {
      throw new BadRequestException('Driver must be online to accept orders');
    }

    // Check if driver has a primary vehicle and its type matches the order's deliveryType
    const vehicle = await this.vehicleRepository.findOne({ where: { driverId: driver.id, isPrimaryVehicle: true } });
    if (!vehicle) {
      throw new BadRequestException('Driver does not have a registered primary vehicle');
    }
    // Map deliveryType to allowed vehicle types (customize as needed)
    const deliveryTypeToVehicleType: Record<string, string[]> = {
      STANDARD: ['SEDAN', 'SUV', 'VAN', 'TRUCK', 'MOTORCYCLE', 'BICYCLE'],
      EXPRESS: ['MOTORCYCLE', 'BICYCLE'],
      SCHEDULED: ['SEDAN', 'SUV', 'VAN', 'TRUCK'],
    };
    const allowedVehicleTypes = deliveryTypeToVehicleType[order.deliveryType] || [];
    if (!allowedVehicleTypes.includes(vehicle.vehicleType)) {
      throw new BadRequestException('Driver vehicle type does not match order delivery type');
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
      driverId: driver.id,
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
    // Find driver by userId (since driverId is actually the user ID from JWT)
    const driver = await this.driverService.findByUserId(driverId);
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
        status: DeliveryStatus.ACCEPTED,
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

  private calculateOrderAmount(distance: number, deliveryType: DeliveryType = DeliveryType.STANDARD, items?: any[]): number {
    const baseRate = 5; // Base rate in currency units
    const perKmRate = 2; // Rate per kilometer
    const perKgRate = 3; // Rate per kilogram

    // Calculate total weight in kg
    let totalWeightKg = 0;
    if (items && Array.isArray(items)) {
      for (const item of items) {
        let weight = item.weight || item.itemSizeValue || 0;
        let unit = item.weightUnit || item.itemSizeUnit || 'kg';
        // Convert to kg if needed
        if (unit === 'g') weight = weight / 1000;
        else if (unit === 'lb') weight = weight * 0.453592;
        else if (unit === 'oz') weight = weight * 0.0283495;
        // else assume kg
        totalWeightKg += weight;
      }
    }

    let amount = baseRate + (distance * perKmRate) + (totalWeightKg * perKgRate);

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

    // Find driver by userId (since driverId is actually the user ID from JWT)
    const driver = await this.driverService.findByUserId(driverId);
    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    if (!order.delivery || order.delivery.driverId !== driver.id) {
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
    const orderResult = await this.createOrder(customerId, createOrderDto);
    const order = Array.isArray(orderResult) ? orderResult[0] : orderResult;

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
      if (!dto.destinations || dto.destinations.length === 0) {
        throw new BadRequestException('At least one destination is required for multi-destination self orders.');
      }
      dto.destinations.forEach(dest => {
        if (!dest.status) dest.status = 'PENDING';
        dest.itemCode = (Math.floor(1000 + Math.random() * 9000)).toString();
        // Generate itemCode for each item in this destination
        if (dest.items && Array.isArray(dest.items)) {
          dest.items.forEach(item => {
            item.itemCode = (Math.floor(1000 + Math.random() * 9000)).toString();
            // TODO: Send OTP to dest.recipientPhoneNumber with item.itemCode if needed
          });
        }
        // TODO: Send OTP to dest.recipientPhoneNumber with dest.itemCode
      });
      totalDistance += this.calculateDistance(
        dto.pickupLatitude,
        dto.pickupLongitude,
        dto.deliveryLatitude,
        dto.deliveryLongitude,
      );
    }

    // Set distance in DTO (for response)
    dto.distance = totalDistance;

    // Price calculation settings (could be loaded from DB/config in future)
    let itemsForPricing = undefined;
    if ('items' in dto && dto.items) {
      itemsForPricing = dto.items;
    } else if (dto.itemSize && dto.itemSizeUnit) {
      itemsForPricing = [{ weight: dto.itemSize, weightUnit: dto.itemSizeUnit }];
    }
    const amount = this.calculateOrderAmount(totalDistance, dto.deliveryType, itemsForPricing);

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

    // For createSelfOrder
    const selfOrderBaseClean = {
      ...dto,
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
      senderAddress: dto.pickupAddress,
      // Do not include receiverName, receiverPhone, receiverAddress for multi-destination
    };
    const selfOrder = this.orderRepository.create(selfOrderBaseClean);
    const selfOrderObj = Array.isArray(selfOrder) ? selfOrder[0] : selfOrder;
    selfOrderObj.customerId = customer.id;
    await this.orderRepository.save(selfOrderObj);
    return selfOrderObj;
  }

  async createCallCenterOrder(adminId: string, createDriverInitiatedOrderDto: CreateDriverInitiatedOrderDto) {
    let customer;
    // Always treat as order for others
    createDriverInitiatedOrderDto.isOrderForOthers = true;

    // Require sender and receiver info
    if (!createDriverInitiatedOrderDto.senderName || !createDriverInitiatedOrderDto.senderPhone || !createDriverInitiatedOrderDto.senderAddress) {
      throw new BadRequestException('Sender info is required');
    }
    if (createDriverInitiatedOrderDto.tripType === TripType.MULTI_DESTINATION) {
      if (!createDriverInitiatedOrderDto.destinations || createDriverInitiatedOrderDto.destinations.length === 0) {
        throw new BadRequestException('At least one destination is required for multi-destination orders.');
      }
      // Set deliveryStatus to PENDING for each destination
      createDriverInitiatedOrderDto.destinations = createDriverInitiatedOrderDto.destinations.map(dest => ({
        ...dest,
        deliveryStatus: dest.deliveryStatus || 'PENDING'
      }));
    } else {
      if (!createDriverInitiatedOrderDto.receiverName || !createDriverInitiatedOrderDto.receiverPhone || !createDriverInitiatedOrderDto.receiverAddress) {
        throw new BadRequestException('Receiver info is required');
      }
    }

    // If customerId is provided, find the customer
    if (createDriverInitiatedOrderDto.customerId) {
      customer = await this.customerService.findOne(createDriverInitiatedOrderDto.customerId);
      if (!customer) {
        throw new NotFoundException('Customer not found');
      }
    } else {
      // First check if a customer already exists with this phone number
      const existingCustomer = await this.customerService.findByPhone(createDriverInitiatedOrderDto.senderPhone);
      if (existingCustomer) {
        customer = existingCustomer;
      } else {
        // Create a new customer based on sender information
        customer = await this.customerService.create({
          phoneNumber: createDriverInitiatedOrderDto.senderPhone,
          fullName: createDriverInitiatedOrderDto.senderName,
          address: createDriverInitiatedOrderDto.senderAddress,
          isPhoneVerified: true,
          isProfileComplete: true,
        });
      }
    }

    // Calculate distance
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
      ) * 2;
    } else if (createDriverInitiatedOrderDto.tripType === TripType.MULTI_DESTINATION) {
      totalDistance += this.calculateDistance(
        createDriverInitiatedOrderDto.pickupLatitude,
        createDriverInitiatedOrderDto.pickupLongitude,
        createDriverInitiatedOrderDto.deliveryLatitude,
        createDriverInitiatedOrderDto.deliveryLongitude,
      );
      let lastLat = createDriverInitiatedOrderDto.deliveryLatitude;
      let lastLng = createDriverInitiatedOrderDto.deliveryLongitude;
      const sortedDestinations = [...(createDriverInitiatedOrderDto.destinations || [])];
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

    // Price calculation
    const BASE_RATE = 50;
    const PER_KM_RATE = 10;
    let amount = BASE_RATE + (totalDistance * PER_KM_RATE);
    let discount = 0;
    if (totalDistance > 20) {
      discount += amount * 0.10;
    }
    if (createDriverInitiatedOrderDto.tripType === TripType.ROUND_TRIP) {
      discount += amount * 0.05;
    }
    if (discount > amount) discount = amount;
    const finalAmount = amount - discount;

    // Find available driver near pickup location
    const availableDrivers = await this.driverService.findAvailableDrivers();
    let assignedDriver = null;
    
    if (availableDrivers.length > 0) {
      // Find the closest driver to pickup location
      let closestDriver = availableDrivers[0];
      let minDistance = Infinity;
      
      for (const driver of availableDrivers) {
        if (driver.latitude && driver.longitude) {
          const distance = this.calculateDistance(
            createDriverInitiatedOrderDto.pickupLatitude,
            createDriverInitiatedOrderDto.pickupLongitude,
            driver.latitude,
            driver.longitude
          );
          if (distance < minDistance) {
            minDistance = distance;
            closestDriver = driver;
          }
        }
      }
      
      assignedDriver = closestDriver;
    }

    const order = this.orderRepository.create({
      paymentType: createDriverInitiatedOrderDto.paymentType,
      isOrderForOthers: true,
      pickupAddress: createDriverInitiatedOrderDto.pickupAddress,
      pickupLatitude: createDriverInitiatedOrderDto.pickupLatitude,
      pickupLongitude: createDriverInitiatedOrderDto.pickupLongitude,
      deliveryAddress: createDriverInitiatedOrderDto.deliveryAddress,
      deliveryLatitude: createDriverInitiatedOrderDto.deliveryLatitude,
      deliveryLongitude: createDriverInitiatedOrderDto.deliveryLongitude,
      deliveryType: createDriverInitiatedOrderDto.deliveryType,
      tripType: createDriverInitiatedOrderDto.tripType,
      itemType: createDriverInitiatedOrderDto.itemType,
      scheduledTime: createDriverInitiatedOrderDto.scheduledDateTime,
      promoCode: createDriverInitiatedOrderDto.promoCode,
      destinations: createDriverInitiatedOrderDto.destinations,
      senderName: createDriverInitiatedOrderDto.senderName,
      senderPhone: createDriverInitiatedOrderDto.senderPhone,
      senderAddress: createDriverInitiatedOrderDto.senderAddress,
      amount,
      finalAmount,
      discount,
      estimatedDistance: totalDistance,
      estimatedDuration: Math.round(totalDistance * 3),
      status: OrderStatus.PENDING,
      isDriverInitiated: false, // Not driver initiated, but call center initiated
      customerId: customer.id,
      driverId: assignedDriver?.id || null,
    });

    await this.orderRepository.save(order);

    // If driver was assigned, create delivery record
    if (assignedDriver) {
      const delivery = this.deliveryRepository.create({
        orderId: order.id,
        driverId: assignedDriver.id,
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
    }

    return {
      order,
      assignedDriver: assignedDriver ? {
        id: assignedDriver.id,
        fullName: assignedDriver.fullName,
        phoneNumber: assignedDriver.phoneNumber,
        averageRating: assignedDriver.averageRating,
      } : null,
      message: assignedDriver ? 'Order created and driver assigned' : 'Order created, no available drivers'
    };
  }

  /**
   * Get orders accepted by a specific driver (both driver-initiated and customer-initiated)
   */
  async getOrdersByDriverId(driverId: string, filterDto: OrderFilterDto) {
    const { status, page = 1, limit = 10, deliveryType, tripType, search, orderType } = filterDto;

    // First, find the driver by userId (since driverId is actually the user ID from JWT)
    let driver;
    try {
      driver = await this.driverService.findByUserId(driverId);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new NotFoundException(`Driver not found for user ID: ${driverId}. Please ensure the driver profile exists.`);
      }
      throw error;
    }

    if (!driver) {
      throw new NotFoundException(`Driver not found for user ID: ${driverId}. Please ensure the driver profile exists.`);
    }

    const query = this.orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.customer', 'customer')
      .leftJoinAndSelect('order.delivery', 'delivery')
      .leftJoinAndSelect('delivery.driver', 'driver')
      .where('delivery.driverId = :driverId', { driverId: driver.id })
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

    // Filter by order type (driver-initiated or customer-initiated)
    if (orderType === 'driver-initiated') {
      query.andWhere('order.isDriverInitiated = :isDriverInitiated', { isDriverInitiated: true });
    } else if (orderType === 'customer-initiated') {
      query.andWhere('order.isDriverInitiated = :isDriverInitiated', { isDriverInitiated: false });
    }

    if (search) {
      query.andWhere(
        '(order.pickupAddress ILIKE :search OR order.deliveryAddress ILIKE :search OR order.senderName ILIKE :search OR order.receiverName ILIKE :search)',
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

  /**
   * Get all orders with advanced filtering and pagination (Admin)
   */
  async getAllOrdersWithFilters(filterDto: any) {
    const { 
      status, 
      startDate, 
      endDate, 
      page = 1, 
      limit = 10, 
      deliveryType, 
      tripType, 
      paymentType,
      orderType,
      driverId,
      customerId,
      search 
    } = filterDto;

    const query = this.orderRepository
      .createQueryBuilder('order')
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

    if (paymentType) {
      query.andWhere('order.paymentType = :paymentType', { paymentType });
    }

    // Filter by order type
    if (orderType === 'driver-initiated') {
      query.andWhere('order.isDriverInitiated = :isDriverInitiated', { isDriverInitiated: true });
    } else if (orderType === 'customer-initiated') {
      query.andWhere('order.isDriverInitiated = :isDriverInitiated', { isDriverInitiated: false });
    }

    if (driverId) {
      query.andWhere('delivery.driverId = :driverId', { driverId });
    }

    if (customerId) {
      query.andWhere('order.customerId = :customerId', { customerId });
    }

    if (startDate) {
      query.andWhere('order.createdAt >= :startDate', { startDate: new Date(startDate) });
    }

    if (endDate) {
      query.andWhere('order.createdAt <= :endDate', { endDate: new Date(endDate) });
    }

    if (search) {
      query.andWhere(
        '(order.pickupAddress ILIKE :search OR order.deliveryAddress ILIKE :search OR order.senderName ILIKE :search OR order.receiverName ILIKE :search OR customer.fullName ILIKE :search OR driver.fullName ILIKE :search)',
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

  async pickupOrder(orderId: string, driverId: string) {
    const order = await this.orderRepository.findOne({ where: { id: orderId }, relations: ['delivery'] });
    if (!order) throw new NotFoundException('Order not found');
    if (order.status !== OrderStatus.ACCEPTED) throw new BadRequestException('Order is not in accepted state');
    if (!order.delivery || order.delivery.driverId !== driverId) throw new UnauthorizedException('Not your order');
    order.status = OrderStatus.IN_TRANSIT;
    await this.orderRepository.save(order);
    order.delivery.status = DeliveryStatus.IN_TRANSIT;
    await this.deliveryRepository.save(order.delivery);
    return order;
  }
}
