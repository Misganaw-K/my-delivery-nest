import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common"
import { InjectRepository } from "@nestjs/typeorm"
import { Repository, MoreThan } from "typeorm"
import { In } from "typeorm"

import { Delivery } from "./entities/delivery.entity"
import { Order } from "../order/entities/order.entity"
import { User } from "../user/entities/user.entity"
import { OrderStatus } from "../../common/enums/order-status.enum"
import { UserRole } from "../../common/enums/user-role.enum"
import { DriverService } from "../driver/driver.service"
import { Driver } from "../driver/entities/driver.entity"
import { DeliveryStatus } from "../../common/enums/delivery-status.enum"
import { CreateDeliveryDto } from "./dto/create-delivery.dto"
import { UpdateDeliveryDto } from "./dto/update-delivery.dto"
import { DeliveryOtp } from './entities/delivery-otp.entity';
import { NotificationService } from '../notification/notification.service';
import { VehicleStatus } from "../../common/enums/vehicle-status.enum";

@Injectable()
export class DeliveryService {
  constructor(
    @InjectRepository(Delivery)
    private readonly deliveryRepository: Repository<Delivery>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly driverService: DriverService,
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    @InjectRepository(DeliveryOtp)
    private readonly deliveryOtpRepository: Repository<DeliveryOtp>,
    private readonly notificationService: NotificationService,
  ) {}

  async getAvailableOrders(driverId: string, latitude: number, longitude: number, radius = 10) {
    // Get orders that are new (PENDING) or confirmed but not yet assigned to a driver
    const availableOrders = await this.orderRepository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.customer", "customer")
      .leftJoin("order.delivery", "delivery")
      .where("order.status IN (:...statuses)", { statuses: [OrderStatus.PENDING, OrderStatus.CONFIRMED] })
      .andWhere("delivery.id IS NULL")
      .orderBy("order.createdAt", "DESC")
      .getMany();

    console.log(`Found ${availableOrders.length} orders before distance filtering`);

    // Calculate distance and add it to each order
    const ordersWithDistance = availableOrders.map(order => {
      const distance = this.calculateDistance(
        latitude,
        longitude,
        order.pickupLatitude,
        order.pickupLongitude
      );
      return { ...order, distance };
    });

    // Filter orders by distance
    const nearbyOrders = ordersWithDistance
      .filter((order) => order.distance <= radius)
      .sort((a, b) => a.distance - b.distance); // Sort by nearest first

    console.log(`Found ${nearbyOrders.length} orders within ${radius}km radius`);

    // Transform the response to include distance
    return nearbyOrders.map(({ distance, ...order }) => ({
      ...order,
      distance: Number(distance.toFixed(2)), // Round to 2 decimal places
      estimatedDuration: Math.round(distance * 3), // Rough estimate: 3 minutes per km
    }));
  }

  async acceptOrder(orderId: string, driverId: string): Promise<Delivery> {
    // Check if order exists and is available
    const order = await this.orderRepository.findOne({
      where: { 
        id: orderId, 
        status: OrderStatus.PENDING // Only allow PENDING orders
      },
      relations: ["delivery"],
    });

    if (!order) {
      throw new BadRequestException("Order not found, not pending, or already accepted/cancelled");
    }

    if (order.delivery) {
      throw new BadRequestException("Order already assigned to another driver");
    }

    // Fetch the Driver entity directly
    const driver = await this.driverRepository.findOne({
      where: { userId: driverId, isActive: true },
      relations: ["vehicles"],
    });

    if (!driver || !driver.isOnline) {
      throw new BadRequestException("Driver must be online to accept orders");
    }

    // Map DeliveryType to VehicleType
    const deliveryTypeToVehicleType = {
      BICYCLE: 'BICYCLE',
      MOTORCYCLE: 'MOTORCYCLE',
    };
    const requiredVehicleType = deliveryTypeToVehicleType[order.deliveryType];
    if (!requiredVehicleType) {
      throw new BadRequestException("Unsupported delivery type for vehicle matching");
    }
    const approvedVehicle = (driver.vehicles || []).find(
      v => v.status === VehicleStatus.APPROVED && v.vehicleType === requiredVehicleType
    );
    if (!approvedVehicle) {
      throw new BadRequestException("Driver does not have an approved vehicle of the required type for this order");
    }

    // Create delivery record
    const delivery = this.deliveryRepository.create({
      orderId,
      driverId,
      status: DeliveryStatus.ACCEPTED,
      acceptedAt: new Date(),
      pickupLatitude: order.pickupLatitude,
      pickupLongitude: order.pickupLongitude,
      dropoffLatitude: order.deliveryLatitude,
      dropoffLongitude: order.deliveryLongitude,
      driverEarnings: this.calculateDriverEarnings(order.finalAmount),
      destinationProgress: [],
      isReturnTrip: false,
    });

    await this.deliveryRepository.save(delivery);

    // Update order status to ACCEPTED directly
    order.status = OrderStatus.ACCEPTED;
    await this.orderRepository.save(order);

    return delivery;
  }

  async updateDeliveryStatus(deliveryId: string, driverId: string, status: OrderStatus) {
    const delivery = await this.deliveryRepository.findOne({
      where: { id: deliveryId, driverId },
      relations: ['order'],
    });

    if (!delivery) {
      throw new NotFoundException('Delivery not found');
    }

    const order = delivery.order;
    const now = new Date();

    switch (status) {
      case OrderStatus.PICKED_UP:
        delivery.status = DeliveryStatus.PICKED_UP;
        delivery.pickupTime = now;
        order.status = OrderStatus.PICKED_UP;
        break;
      case OrderStatus.IN_TRANSIT:
        if (!delivery.pickupTime) {
          throw new BadRequestException('Order must be picked up first');
        }
        delivery.status = DeliveryStatus.IN_TRANSIT;
        order.status = OrderStatus.IN_TRANSIT;
        break;
      case OrderStatus.DELIVERED:
        if (!delivery.pickupTime) {
          throw new BadRequestException('Order must be picked up first');
        }
        delivery.status = DeliveryStatus.COMPLETED;
        delivery.dropoffTime = now;
        delivery.isCompleted = true;
        order.status = OrderStatus.DELIVERED;
        break;
      case OrderStatus.FAILED:
        delivery.status = DeliveryStatus.FAILED;
        order.status = OrderStatus.FAILED;
        break;
      default:
        throw new BadRequestException('Invalid status update');
    }

    await this.deliveryRepository.save(delivery);
    await this.orderRepository.save(order);

    return { delivery, order };
  }

  async getDriverDeliveries(driverId: string, page = 1, limit = 10) {
    const query = this.deliveryRepository
      .createQueryBuilder('delivery')
      .leftJoinAndSelect('delivery.order', 'order')
      .where('delivery.driverId = :driverId', { driverId })
      .andWhere('delivery.isCompleted = :isCompleted', { isCompleted: false })
      .orderBy('delivery.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [deliveries, total] = await query.getManyAndCount();

    return {
      deliveries,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getDriverEarnings(driverId: string, startDate?: Date, endDate?: Date) {
    const query = this.deliveryRepository
      .createQueryBuilder("delivery")
      .select("SUM(delivery.driverEarnings)", "totalEarnings")
      .addSelect("COUNT(delivery.id)", "totalDeliveries")
      .addSelect("AVG(delivery.driverEarnings)", "averageEarnings")
      .where("delivery.driverId = :driverId", { driverId })
      .andWhere("delivery.isCompleted = :isCompleted", { isCompleted: true })

    if (startDate && endDate) {
      query.andWhere("delivery.deliveredAt BETWEEN :startDate AND :endDate", {
        startDate,
        endDate,
      })
    }

    const result = await query.getRawOne()

    return {
      totalEarnings: Number.parseFloat(result.totalEarnings) || 0,
      totalDeliveries: Number.parseInt(result.totalDeliveries) || 0,
      averageEarnings: Number.parseFloat(result.averageEarnings) || 0,
    }
  }

  async getDriverEarningsByPeriod(driverId: string, period: "weekly" | "monthly" | "yearly") {
    let dateFormat: string
    let groupBy: string

    switch (period) {
      case "weekly":
        dateFormat = "YYYY-WW"
        groupBy = "week"
        break
      case "monthly":
        dateFormat = "YYYY-MM"
        groupBy = "month"
        break
      case "yearly":
        dateFormat = "YYYY"
        groupBy = "year"
        break
    }

    const earnings = await this.deliveryRepository
      .createQueryBuilder("delivery")
      .select(`DATE_TRUNC('${groupBy}', delivery.deliveredAt)`, "period")
      .addSelect("SUM(delivery.driverEarnings)", "earnings")
      .addSelect("COUNT(delivery.id)", "deliveries")
      .where("delivery.driverId = :driverId", { driverId })
      .andWhere("delivery.isCompleted = :isCompleted", { isCompleted: true })
      .groupBy("period")
      .orderBy("period", "DESC")
      .limit(12) // Last 12 periods
      .getRawMany()

    return earnings.map((item) => ({
      period: item.period,
      earnings: Number.parseFloat(item.earnings),
      deliveries: Number.parseInt(item.deliveries),
    }))
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
  }

  private calculateDriverEarnings(orderAmount: number): number {
    // Driver gets 80% of delivery fee (implement your business logic)
    const deliveryFee = orderAmount * 0.15 // 15% delivery fee
    return deliveryFee * 0.8 // Driver gets 80%
  }

  async create(createDeliveryDto: CreateDeliveryDto): Promise<Delivery> {
    const order = await this.orderRepository.findOne({
      where: { id: createDeliveryDto.orderId },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    const driver = await this.driverRepository.findOne({
      where: { id: createDeliveryDto.driverId },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    const delivery = this.deliveryRepository.create({
      orderId: createDeliveryDto.orderId,
      driverId: createDeliveryDto.driverId,
      status: DeliveryStatus.PENDING,
      driverEarnings: createDeliveryDto.driverEarnings || 0,
      pickupLatitude: order.pickupLatitude,
      pickupLongitude: order.pickupLongitude,
      dropoffLatitude: order.deliveryLatitude,
      dropoffLongitude: order.deliveryLongitude,
      destinationProgress: [],
      isReturnTrip: createDeliveryDto.isReturnTrip || false,
    });

    return await this.deliveryRepository.save(delivery);
  }

  async findOne(id: string): Promise<Delivery> {
    const delivery = await this.deliveryRepository.findOne({
      where: { id },
      relations: ['order', 'driver'],
    });

    if (!delivery) {
      throw new NotFoundException('Delivery not found');
    }

    return delivery;
  }

  async updateStatus(id: string, status: DeliveryStatus, notes?: string): Promise<Delivery> {
    const delivery = await this.findOne(id);
    const now = new Date();

    switch (status) {
      case DeliveryStatus.ACCEPTED:
        delivery.status = DeliveryStatus.ACCEPTED;
        break;

      case DeliveryStatus.PICKED_UP:
        if (delivery.status !== DeliveryStatus.ACCEPTED) {
          throw new BadRequestException('Delivery must be accepted first');
        }
        delivery.status = DeliveryStatus.PICKED_UP;
        delivery.pickupTime = now;
        break;

      case DeliveryStatus.IN_TRANSIT:
        if (delivery.status !== DeliveryStatus.PICKED_UP) {
          throw new BadRequestException('Delivery must be picked up first');
        }
        delivery.status = DeliveryStatus.IN_TRANSIT;
        break;

      case DeliveryStatus.COMPLETED:
        if (delivery.status !== DeliveryStatus.IN_TRANSIT) {
          throw new BadRequestException('Delivery must be in transit first');
        }
        delivery.status = DeliveryStatus.COMPLETED;
        delivery.dropoffTime = now;
        break;

      case DeliveryStatus.CANCELLED:
        if (delivery.status === DeliveryStatus.COMPLETED) {
          throw new BadRequestException('Cannot cancel completed delivery');
        }
        delivery.status = DeliveryStatus.CANCELLED;
        delivery.cancellationReason = notes;
        break;

      case DeliveryStatus.FAILED:
        if (delivery.status === DeliveryStatus.COMPLETED) {
          throw new BadRequestException('Cannot mark completed delivery as failed');
        }
        delivery.status = DeliveryStatus.FAILED;
        delivery.cancellationReason = notes;
        break;

      default:
        throw new BadRequestException('Invalid delivery status');
    }

    return await this.deliveryRepository.save(delivery);
  }

  async updateDestinationProgress(id: string, progress: any): Promise<Delivery> {
    const delivery = await this.findOne(id);
    delivery.destinationProgress = progress;
    return await this.deliveryRepository.save(delivery);
  }

  async updateDriverEarnings(id: string, earnings: number): Promise<Delivery> {
    const delivery = await this.findOne(id);
    delivery.driverEarnings = earnings;
    return await this.deliveryRepository.save(delivery);
  }

  async findByDriver(driverId: string, page: number = 1, limit: number = 10) {
    const [deliveries, total] = await this.deliveryRepository.findAndCount({
      where: { driverId },
      relations: ['order'],
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return {
      deliveries,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findByOrder(orderId: string): Promise<Delivery> {
    const delivery = await this.deliveryRepository.findOne({
      where: { orderId },
      relations: ['driver'],
    });

    if (!delivery) {
      throw new NotFoundException('Delivery not found');
    }

    return delivery;
  }

  async startDelivery(deliveryId: string, driverId: string, destinationIndex?: number) {
    const delivery = await this.deliveryRepository.findOne({ where: { id: deliveryId }, relations: ['order'] });
    if (!delivery) throw new NotFoundException('Delivery not found');

    delivery.status = DeliveryStatus.IN_TRANSIT;
    delivery.pickupTime = new Date();
    await this.deliveryRepository.save(delivery);

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min expiry
    await this.deliveryOtpRepository.save({
      deliveryId,
      destinationIndex,
      otp,
      expiresAt,
      used: false,
    });
    // Get phone numbers
    const senderPhone = delivery.order.senderPhone;
    let receiverPhone;
    if (destinationIndex !== undefined && Array.isArray(delivery.order.destinations)) {
      receiverPhone = delivery.order.destinations[destinationIndex]?.recipientPhoneNumber;
    } else {
      // fallback: use senderPhone (self) or undefined
      receiverPhone = delivery.order.senderPhone;
    }
    // Send SMS to both (mocked, returns OTP)
    const senderOtp = await this.notificationService.sendSms(senderPhone, `Your delivery OTP is: ${otp}`, otp);
    const receiverOtp = await this.notificationService.sendSms(receiverPhone, `Your delivery OTP is: ${otp}`, otp);
    // Return OTPs for testing/demo
    return {
      message: 'Delivery started, OTP sent to sender and receiver',
      senderPhone,
      receiverPhone,
      otp,
      usage: {
        curl: `curl -X POST http://localhost:3000/delivery/${deliveryId}/complete -H \"Authorization: Bearer <DRIVER_TOKEN>\" -H \"Content-Type: application/json\" -d '{\"otp\": " + otp + ", \"destinationIndex\": " + (destinationIndex !== undefined ? destinationIndex : 'null') + "}'`
      }
    };
  }

  async completeDeliveryWithOtp(deliveryId: string, otp: string, driverId: string, destinationIndex?: number) {
    // Find OTP in DB, check expiry and match
    const otpRecord = await this.deliveryOtpRepository.findOne({
      where: {
        deliveryId,
        destinationIndex,
        otp,
        used: false,
        expiresAt: MoreThan(new Date()),
      },
    });
    if (!otpRecord) throw new Error('Invalid or expired OTP');
    // Mark OTP as used
    otpRecord.used = true;
    await this.deliveryOtpRepository.save(otpRecord);

    const delivery = await this.deliveryRepository.findOne({ where: { id: deliveryId }, relations: ['order'] });
    if (!delivery) throw new NotFoundException('Delivery not found');

    delivery.status = DeliveryStatus.COMPLETED;
    delivery.dropoffTime = new Date();
    delivery.isCompleted = true;
    await this.deliveryRepository.save(delivery);

    // Optionally, send SMS to sender/receiver about completion
  }

  /**
   * Get the current driver location for a delivery (for customer tracking)
   */
  async getDriverLocationForDelivery(deliveryId: string) {
    const delivery = await this.deliveryRepository.findOne({ where: { id: deliveryId }, relations: ['driver'] });
    if (!delivery || !delivery.driver) {
      throw new NotFoundException('Delivery or driver not found');
    }
    const { latitude, longitude, lastLocationUpdate } = delivery.driver;
    if (latitude == null || longitude == null) {
      throw new NotFoundException('Driver location not available');
    }
    return {
      latitude,
      longitude,
      lastLocationUpdate,
    };
  }
}
