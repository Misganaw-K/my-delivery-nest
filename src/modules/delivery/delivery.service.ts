import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common"
import { InjectRepository } from "@nestjs/typeorm"
import { Repository, MoreThan } from "typeorm"
import { Delivery } from "./entities/delivery.entity"
import { Order } from "../order/entities/order.entity"
import { User } from "../user/entities/user.entity"
import { OrderStatus } from "../../common/enums/order-status.enum"
import { DriverService } from "../driver/driver.service"
import { Driver } from "../driver/entities/driver.entity"
import { DeliveryStatus } from "../../common/enums/delivery-status.enum"
import { CreateDeliveryDto } from "./dto/create-delivery.dto"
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
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    @InjectRepository(DeliveryOtp)
    private readonly deliveryOtpRepository: Repository<DeliveryOtp>,
    private readonly notificationService: NotificationService,
  ) { }

  async getAvailableOrders(
    driverId: string,
    latitude: number,
    longitude: number,
    radius = 50,
    page = 1,
    limit = 10
  ) {
    // Fetch driver and log
    const driver = await this.driverRepository.findOne({ where: { id: driverId, isActive: true } });
    //console.log("Fetched driver:", driver);

    if (!driver) {
      //console.log("No driver found or driver is not active");
      return {
        orders: [],
        pagination: { total: 0, page: 1, limit: 10, totalPages: 0 },
        reason: "Driver not found or not active"
      };
    }
    if (!driver.isOnline) {
      // console.log("Driver is not online");
      return {
        orders: [],
        pagination: { total: 0, page: 1, limit: 10, totalPages: 0 },
        reason: "Driver is not online"
      };
    }

    // Validate driver coordinates
    if (
      driver.latitude == null || driver.longitude == null ||
      isNaN(Number(driver.latitude)) || isNaN(Number(driver.longitude))
    ) {
      console.warn('Driver location is missing or invalid:', driver.latitude, driver.longitude);
      return {
        orders: [],
        pagination: { total: 0, page: 1, limit: 10, totalPages: 0 },
        reason: 'Driver location not available or invalid',
      };
    }

    // Fetch available orders and log
    const availableOrders = await this.orderRepository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.customer", "customer")
      .leftJoin("order.delivery", "delivery")
      .where("order.status = :status", { status: OrderStatus.PENDING })
      .andWhere("delivery.id IS NULL")
      .orderBy("order.createdAt", "DESC")
      .getMany();


    const ordersWithDistance = availableOrders.map(order => {
      const pickupLat = Number(order.pickupLatitude);
      const pickupLng = Number(order.pickupLongitude);
      if (
        order.pickupLatitude == null || order.pickupLongitude == null ||
        isNaN(pickupLat) || isNaN(pickupLng)
      ) {
        // console.warn('Order pickup location is missing or invalid:', order.id, order.pickupLatitude, order.pickupLongitude);
        return { ...order, distance: NaN };
      }
      const distance = this.calculateDistance(
        Number(driver.latitude),
        Number(driver.longitude),
        pickupLat,
        pickupLng
      );
      return { ...order, distance };
    });

    ordersWithDistance.forEach(order => {
      console.log('Order', order.id, 'distance type:', typeof order.distance, 'value:', order.distance);
    });

    // Log the value and type of radius
    console.log('Radius value and type:', radius, typeof radius);
    const r = Number(radius);
    const effectiveRadius = isNaN(r) || r <= 0 ? 50 : r;

    // Robust filter: always use Number for comparison
    const nearbyOrders = ordersWithDistance
      .filter(order => Number(order.distance) <= effectiveRadius)
      .sort((a, b) => Number(a.distance) - Number(b.distance));

    // Pagination
    const total = nearbyOrders.length;
    const start = (page - 1) * limit;
    const end = start + limit;
    const paginatedOrders = nearbyOrders.slice(start, end);

    return {
      orders: paginatedOrders.map(({ distance, ...order }) => ({
        ...order,
        distance: Number(distance?.toFixed(2)),
        estimatedDuration: Math.round(distance * 3),
      })),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      reason: total === 0 ? "No available orders nearby" : undefined
    };
  }

  async acceptOrder(orderId: string, driverId: string): Promise<Delivery> {
    if (!orderId) {
      throw new BadRequestException('orderId is required and was not provided');
    }
    // Use a transaction for atomicity
    return await this.deliveryRepository.manager.transaction(async (manager) => {
      // 1. Lock the order row for update, no relations
      const order = await manager.getRepository(Order).findOne({
        where: [
          { id: orderId, status: OrderStatus.PENDING },
          { id: orderId, status: OrderStatus.CONFIRMED },
        ],
        lock: { mode: "pessimistic_write" },
      });
      if (!order) {
        throw new BadRequestException("Order not found, not available, or already accepted/cancelled");
      }
      // 2. Check for existing delivery for this order
      const existingDelivery = await manager.getRepository(Delivery).findOne({
        where: { orderId: order.id }
      });
      if (existingDelivery) {
        throw new BadRequestException("Order already assigned to another driver");
      }
      // Find driver by userId (logged-in user) and include vehicles
      const driver = await manager.getRepository(Driver).findOne({
        where: { id: driverId, isActive: true },
        relations: ["vehicles"],
      });
      if (!driver || !driver.isOnline) {
        throw new BadRequestException("Driver must be online and active to accept orders");
      }
      // Check if driver already has an active (not completed) delivery
      const activeDelivery = await manager.getRepository(Delivery).findOne({
        where: {
          driverId: driver.id,
          isCompleted: false,
        },
      });
      if (activeDelivery) {
        throw new BadRequestException('You must complete your current delivery before accepting a new order.');
      }
      // Vehicle type check (robust)
      const deliveryTypeToVehicleType = {
        STANDARD: ['BICYCLE'],
        EXPRESS: ['MOTORCYCLE'],
        SCHEDULED: ['BICYCLE', 'MOTORCYCLE'],
      };
      const allowedVehicleTypes = deliveryTypeToVehicleType[order.deliveryType] || [];
      const hasValidVehicle = driver.vehicles && driver.vehicles.some(v => allowedVehicleTypes.includes(v.vehicleType));
      if (!hasValidVehicle) {
        throw new BadRequestException("Driver does not have a valid vehicle for this delivery type");
      }
      // Create delivery
      const delivery = manager.getRepository(Delivery).create({
        orderId: order.id,
        driverId: driver.id,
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
      await manager.getRepository(Delivery).save(delivery);
      // Update order status
      order.status = OrderStatus.ACCEPTED;
      await manager.getRepository(Order).save(order);
      return delivery;
    });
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

    // Before saving delivery, ensure orderId is set if order is present
    if (delivery && !delivery.orderId && delivery.order) {
      delivery.orderId = delivery.order.id;
    }
    await this.safeSaveDelivery(delivery);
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
      .select(`DATE_TRUNC('${groupBy}', delivery.dropoffTime)`, "period")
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

    // Before saving delivery, ensure orderId is set if order is present
    if (delivery && !delivery.orderId && delivery.order) {
      delivery.orderId = delivery.order.id;
    }
    return await this.safeSaveDelivery(delivery);
  }

  async updateDestinationProgress(id: string, progress: any): Promise<Delivery> {
    const delivery = await this.findOne(id);
    delivery.destinationProgress = progress;
    // Before saving delivery, ensure orderId is set if order is present
    if (delivery && !delivery.orderId && delivery.order) {
      delivery.orderId = delivery.order.id;
    }
    return await this.safeSaveDelivery(delivery);
  }

  async updateDriverEarnings(id: string, earnings: number): Promise<Delivery> {
    const delivery = await this.findOne(id);
    delivery.driverEarnings = earnings;
    // Before saving delivery, ensure orderId is set if order is present
    if (delivery && !delivery.orderId && delivery.order) {
      delivery.orderId = delivery.order.id;
    }
    return await this.safeSaveDelivery(delivery);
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

  async startDelivery(deliveryId: string, driverId: string) {
    const delivery = await this.deliveryRepository.findOne({ where: { id: deliveryId }, relations: ['order'] });
    if (!delivery) throw new NotFoundException('Delivery not found');

    delivery.status = DeliveryStatus.IN_TRANSIT;
    delivery.pickupTime = new Date();
    // Before saving delivery, ensure orderId is set if order is present
    if (delivery && !delivery.orderId && delivery.order) {
      delivery.orderId = delivery.order.id;
    }
    await this.safeSaveDelivery(delivery);

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min expiry

    // Determine trip type and receiver
    const { tripType, destinations } = delivery.order;
    const senderPhone = delivery.order.senderPhone;
    let receiverPhone;
    let receiverName;
    let usedDestinationIndex: number | null = null;

    if (tripType === 'MULTI_DESTINATION' && Array.isArray(destinations) && destinations.length > 0) {
      // Find first destination that is not delivered/completed
      const pendingIdx = destinations.findIndex(dest =>
        !['DELIVERED', 'COMPLETED'].includes((dest.deliveryStatus || dest.status || '').toUpperCase())
      );
      if (pendingIdx === -1) {
        throw new BadRequestException('All destinations already completed');
      }
      const dest = destinations[pendingIdx];
      receiverPhone = dest.recipientPhoneNumber;
      receiverName = dest.recipientFullName;
      usedDestinationIndex = pendingIdx;
      // Save OTP with destinationIndex
      await this.deliveryOtpRepository.save({
        deliveryId,
        destinationIndex: pendingIdx,
        otp,
        expiresAt,
        used: false,
      });
    } else {
      // ONE_WAY or ROUND_TRIP: use main receiver fields from order entity or fallback to sender
      receiverPhone = (delivery.order as any).receiverPhone || delivery.order.senderPhone;
      receiverName = (delivery.order as any).receiverName || delivery.order.senderName;
      usedDestinationIndex = null;
      await this.deliveryOtpRepository.save({
        deliveryId,
        otp,
        expiresAt,
        used: false,
      });
    }

    // Send SMS to both sender and receiver with the same message
    const message = `Your OTP to start the trip is: ${otp}`;
    await this.notificationService.sendSms(senderPhone, message, otp);
    if (receiverPhone && receiverPhone !== senderPhone) {
      await this.notificationService.sendSms(receiverPhone, message, otp);
    }

    return {
      message: 'Delivery started, OTP sent to sender and receiver',
      senderPhone,
      receiverPhone,
      otp,
      tripType,
      destinationIndex: usedDestinationIndex,
      receiverName,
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
    // Before saving delivery, ensure orderId is set if order is present
    if (delivery && !delivery.orderId && delivery.order) {
      delivery.orderId = delivery.order.id;
    }
    await this.safeSaveDelivery(delivery);

    // Optionally, send SMS to sender/receiver about completion

    // Return a response object
    return {
      message: 'Delivery completed successfully',
      deliveryId: delivery.id,
      orderId: delivery.order.id,
      completedAt: delivery.dropoffTime,
      status: delivery.status,
    };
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

  async updateDelivery(id: string, update: Partial<Delivery>): Promise<Delivery> {
    const delivery = await this.deliveryRepository.findOne({ where: { id } });
    if (!delivery) throw new NotFoundException('Delivery not found');
    Object.assign(delivery, update);
    // Defensive: ensure orderId is not lost
    if (!delivery.orderId && delivery.order) {
      delivery.orderId = delivery.order.id;
    }
    return this.safeSaveDelivery(delivery);
  }

  private async safeSaveDelivery(delivery: Delivery) {
    if (!delivery.orderId && delivery.order) {
      delivery.orderId = delivery.order.id;
    }
    console.log('Saving delivery:', delivery.id, 'orderId:', delivery.orderId, 'order:', delivery.order?.id);
    if (!delivery.orderId) {
      throw new BadRequestException('Cannot save delivery: orderId is missing and order relation is not loaded.');
    }
    return this.deliveryRepository.save(delivery);
  }
}
