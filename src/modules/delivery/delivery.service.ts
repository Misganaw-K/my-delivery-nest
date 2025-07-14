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
    const driver = await this.driverRepository.findOne({ where: { id: driverId, isActive: true }, relations: ['vehicles'] });
    if (!driver) {
      return {
        orders: [],
        pagination: { total: 0, page: 1, limit: 10, totalPages: 0 },
        reason: "Driver not found or not active"
      };
    }
    if (!driver.isOnline) {
      return {
        orders: [],
        pagination: { total: 0, page: 1, limit: 10, totalPages: 0 },
        reason: "Driver is not online"
      };
    }

    if (
      latitude == null || longitude == null ||
      isNaN(Number(latitude)) || isNaN(Number(longitude))
    ) {
      console.warn('Incoming location is missing or invalid:', latitude, longitude);
      return {
        orders: [],
        pagination: { total: 0, page: 1, limit: 10, totalPages: 0 },
        reason: 'Location not available or invalid',
      };
    }

    // Fetch available orders
    const availableOrders = await this.orderRepository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.customer", "customer")
      .leftJoin("order.delivery", "delivery")
      .where("order.status = :status", { status: OrderStatus.PENDING })
      .andWhere("delivery.id IS NULL")
      .orderBy("order.createdAt", "DESC")
      .getMany();

    // Defensive: filter out orders with missing or invalid status
    const validStatuses = Object.values(OrderStatus);
    const safeAvailableOrders = availableOrders.filter(order => {
      if (!order.status) return false;
      if (!validStatuses.includes(order.status)) return false;
      return true;
    });

    // Vehicle type mapping for delivery types
    const deliveryTypeToVehicleType = {
      STANDARD: ['BICYCLE'],
      EXPRESS: ['MOTORCYCLE'],
      SCHEDULED: ['BICYCLE', 'MOTORCYCLE'],
    };

    // Only consider driver's APPROVED vehicles
    const approvedVehicles = (driver.vehicles || []).filter(v => v.status === 'APPROVED');
    const driverVehicleTypes = approvedVehicles.map(v => v.vehicleType);
    const driverBalance = Number(driver.balance) || 0;

    // First filter orders by vehicle type
    const vehicleTypeFilteredOrders = safeAvailableOrders.filter(order => {
      const allowedVehicleTypes = deliveryTypeToVehicleType[order.deliveryType] || [];
      return driverVehicleTypes.some(type => allowedVehicleTypes.includes(type));
    });

    // Calculate distance for vehicle-type-eligible orders
    const ordersWithDistance = vehicleTypeFilteredOrders.map(order => {
      const pickupLat = Number(order.pickupLatitude);
      const pickupLng = Number(order.pickupLongitude);
      if (
        order.pickupLatitude == null || order.pickupLongitude == null ||
        isNaN(pickupLat) || isNaN(pickupLng)
      ) {
        return { ...order, distance: NaN };
      }
      const driverLat = Number(latitude);
      const driverLng = Number(longitude);
      const distance = this.calculateDistance(
        driverLat,
        driverLng,
        pickupLat,
        pickupLng
      );
      return { ...order, distance };
    });

    // Filter by incoming location and radius
    const r = Number(radius);
    const effectiveRadius = isNaN(r) || r <= 0 ? 50 : r;
    const nearbyOrders = ordersWithDistance
      .filter(order => Number(order.distance) <= effectiveRadius)
      .sort((a, b) => Number(a.distance) - Number(b.distance));
  

    // Filter by balance
    const filteredOrders = nearbyOrders.filter(order => {
      const hasEnoughBalance = driverBalance >= Number(order.finalAmount);
      return hasEnoughBalance;
    });

    // Pagination
    const total = filteredOrders.length;
    const start = (page - 1) * limit;
    const end = start + limit;
    const paginatedOrders = filteredOrders.slice(start, end);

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
      reason: total === 0 ? "Insufficient balance or no matching vehicle type for available orders." : undefined
    };
  }

  async acceptOrder(orderId: string, driverId: string): Promise<{ delivery: Delivery, order: Order, otp?: string, expiresAt?: Date, receiverPhone?: string, senderPhone?: string, receiverName?: string, destinationIndex?: number | null, message?: string }> {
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
        throw new BadRequestException("Order already assigned to driver");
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
      const activeDelivery = await this.getActiveDeliveryForDriver(driver.id);
      console.log("active delivery",activeDelivery)
      if (activeDelivery) {
        throw new BadRequestException(`You must complete your current delivery before accepting a new order. Active delivery ID: ${activeDelivery.id}`);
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
      // Reload order with delivery relation
      const updatedOrder = await manager.getRepository(Order).findOne({
        where: { id: order.id },
        relations: ['delivery'],
      });
      return { delivery, order: updatedOrder };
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
        delivery.status = DeliveryStatus.DELIVERED;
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

    return { order };
  }

  async getDriverDeliveries(driverId: string, page = 1, limit = 10) {
    const query = this.deliveryRepository
      .createQueryBuilder('delivery')
      .leftJoinAndSelect('delivery.order', 'order')
      .where('delivery.driverId = :driverId', { driverId })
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

  async getDriverActiveDeliveries(driverId: string, page = 1, limit = 10) {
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

  async getActiveDeliveryForDriver(driverId: string) {
    const activeDelivery = await this.deliveryRepository.findOne({
      where: {
        driverId,
        isCompleted: false,
      },
      relations: ['order'],
    });

    return activeDelivery;
  }

  async debugDriverDeliveryStatus(driverId: string) {
    // Check all deliveries for this driver
    const allDeliveries = await this.deliveryRepository.find({
      where: { driverId },
      relations: ['order'],
      order: { createdAt: 'DESC' }
    });

    // Check active deliveries specifically
    const activeDeliveries = await this.deliveryRepository.find({
      where: { 
        driverId,
        isCompleted: false 
      },
      relations: ['order'],
      order: { createdAt: 'DESC' }
    });

    // Check driver status
    const driver = await this.driverRepository.findOne({
      where: { id: driverId },
      relations: ['vehicles']
    });

    return {
      driver: {
        id: driver?.id,
        isOnline: driver?.isOnline,
        isActive: driver?.isActive,
        vehicles: driver?.vehicles?.map(v => ({ id: v.id, vehicleType: v.vehicleType, status: v.status }))
      },
      allDeliveries: allDeliveries.map(d => ({
        id: d.id,
        status: d.status,
        isCompleted: d.isCompleted,
        orderId: d.orderId,
        orderStatus: d.order?.status,
        createdAt: d.createdAt,
        acceptedAt: d.acceptedAt,
        pickupTime: d.pickupTime,
        dropoffTime: d.dropoffTime
      })),
      activeDeliveries: activeDeliveries.map(d => ({
        id: d.id,
        status: d.status,
        isCompleted: d.isCompleted,
        orderId: d.orderId,
        orderStatus: d.order?.status,
        createdAt: d.createdAt,
        acceptedAt: d.acceptedAt,
        pickupTime: d.pickupTime,
        dropoffTime: d.dropoffTime
      })),
      canAcceptNewOrder: activeDeliveries.length === 0 && driver?.isOnline && driver?.isActive
    };
  }

  async getDriverEarnings(driverId: string, startDate?: Date, endDate?: Date) {
    // Fetch all deliveries for this driver with status DELIVERED
    const qb = this.deliveryRepository.createQueryBuilder('delivery')
      .where('delivery.driverId = :driverId', { driverId })
      .andWhere('delivery.status = :status', { status: 'DELIVERED' });

    if (startDate && endDate) {
      qb.andWhere('delivery.dropoffTime BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });
    }

    const deliveries = await qb.getMany();
    const totalEarnings = deliveries.reduce((sum, d) => sum + Number(d.driverEarnings || 0), 0);
    const totalDeliveries = deliveries.length;
    const averageEarnings = totalDeliveries > 0 ? totalEarnings / totalDeliveries : 0;

    return {
      totalEarnings,
      totalDeliveries,
      averageEarnings,
    };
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

  async reassignDeliveryToDriver(deliveryId: string, newDriverId: string) {
    const delivery = await this.deliveryRepository.findOne({ 
      where: { id: deliveryId },
      relations: ['order', 'driver']
    });
    
    if (!delivery) {
      throw new NotFoundException('Delivery not found');
    }

    // Check if new driver exists and is active
    const newDriver = await this.driverRepository.findOne({
      where: { id: newDriverId, isActive: true },
      relations: ['vehicles']
    });

    if (!newDriver) {
      throw new BadRequestException('New driver not found or not active');
    }

    // Check if new driver is online
    if (!newDriver.isOnline) {
      throw new BadRequestException('New driver must be online');
    }

    // Check if new driver has valid vehicle for this delivery type
    const deliveryTypeToVehicleType = {
      STANDARD: ['BICYCLE'],
      EXPRESS: ['MOTORCYCLE'],
      SCHEDULED: ['BICYCLE', 'MOTORCYCLE'],
    };
    
    const allowedVehicleTypes = deliveryTypeToVehicleType[delivery.order.deliveryType] || [];
    const hasValidVehicle = newDriver.vehicles && newDriver.vehicles.some(v => allowedVehicleTypes.includes(v.vehicleType));
    
    if (!hasValidVehicle) {
      throw new BadRequestException("New driver does not have a valid vehicle for this delivery type");
    }

    // Update delivery with new driver
    delivery.driverId = newDriverId;
    await this.deliveryRepository.save(delivery);

    return {
      message: 'Delivery reassigned successfully',
      delivery: {
        id: delivery.id,
        driverId: delivery.driverId,
        orderId: delivery.orderId,
        status: delivery.status
      },
      newDriver: {
        id: newDriver.id,
        isOnline: newDriver.isOnline,
        isActive: newDriver.isActive
      }
    };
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

      case DeliveryStatus.DELIVERED:
        if (delivery.status !== DeliveryStatus.IN_TRANSIT) {
          throw new BadRequestException('Delivery must be in transit first');
        }
        delivery.status = DeliveryStatus.DELIVERED;
        delivery.dropoffTime = now;
        break;

      case DeliveryStatus.CANCELLED:
        if (delivery.status === DeliveryStatus.DELIVERED) {
          throw new BadRequestException('Cannot cancel completed delivery');
        }
        delivery.status = DeliveryStatus.CANCELLED;
        delivery.cancellationReason = notes;
        break;

      case DeliveryStatus.FAILED:
        if (delivery.status === DeliveryStatus.DELIVERED) {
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

  async startDelivery(deliveryId: string, driverId: string): Promise<{ order: Order, otp: string, expiresAt: Date, receiverPhone: string, senderPhone: string, receiverName: string, destinationIndex: number | null, message: string }> {
    const delivery = await this.deliveryRepository.findOne({ where: { id: deliveryId }, relations: ['order'] });
    if (!delivery) throw new NotFoundException('Delivery not found');

    // Check if delivery is already in transit and has existing OTP
    if (delivery.status === DeliveryStatus.IN_TRANSIT) {
      const existingOtp = await this.checkExistingOtp(deliveryId);
      if (existingOtp) {
        // Determine trip type and receiver for existing delivery
        const { tripType, destinations } = delivery.order;
        const senderPhone = delivery.order.senderPhone;
        let receiverPhone;
        let receiverName;
        let usedDestinationIndex: number | null = null;

        if (tripType === 'MULTI_DESTINATION' && Array.isArray(destinations) && destinations.length > 0) {
          // Find first destination that is not delivered/completed
          const pendingIdx = destinations.findIndex(dest =>
            (dest.deliveryStatus || dest.status || '').toUpperCase() !== 'DELIVERED'
          );
          if (pendingIdx === -1) {
            throw new BadRequestException('All destinations already delivered');
          }
          const dest = destinations[pendingIdx];
          receiverPhone = dest.recipientPhoneNumber;
          receiverName = dest.recipientFullName;
          usedDestinationIndex = pendingIdx;
        } else {
          receiverPhone = (delivery.order as any).receiverPhone || delivery.order.senderPhone;
          receiverName = (delivery.order as any).receiverName || delivery.order.senderName;
          usedDestinationIndex = null;
        }

        // Reload order with delivery relation
        const updatedOrder = await this.orderRepository.findOne({
          where: { id: delivery.order.id },
          relations: ['delivery'],
        });

        return {
          order: updatedOrder,
          otp: existingOtp.otp,
          expiresAt: existingOtp.expiresAt,
          receiverPhone,
          senderPhone,
          receiverName,
          destinationIndex: usedDestinationIndex,
          message: 'Delivery already in transit. Using existing OTP.'
        };
      }
    }

    delivery.status = DeliveryStatus.IN_TRANSIT;
    delivery.pickupTime = new Date();
    // Before saving delivery, ensure orderId is set if order is present
    if (delivery && !delivery.orderId && delivery.order) {
      delivery.orderId = delivery.order.id;
    }
    // Update order status as well
    if (delivery.order) {
      delivery.order.status = OrderStatus.IN_TRANSIT;
      await this.orderRepository.save(delivery.order);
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
        (dest.deliveryStatus || dest.status || '').toUpperCase() !== 'DELIVERED'
      );
      if (pendingIdx === -1) {
        throw new BadRequestException('All destinations already delivered');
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

    // Reload order with delivery relation
    const updatedOrder = await this.orderRepository.findOne({
      where: { id: delivery.order.id },
      relations: ['delivery'],
    });
    
    return { 
      order: updatedOrder,
      otp, // Include OTP in response for testing
      expiresAt,
      receiverPhone,
      senderPhone,
      receiverName,
      destinationIndex: usedDestinationIndex,
      message: 'Delivery started successfully. OTP sent to sender and receiver.'
    };
  }

  async completeDeliveryWithOtp(deliveryId: string, otp: string, driverId: string, destinationIndex?: number) {
    // Find the latest unused OTP for this delivery and destinationIndex (if provided)
    const otpRecord = await this.deliveryOtpRepository.findOne({
      where: {
        deliveryId,
        destinationIndex,
        otp,
        used: false,
      },
      order: { expiresAt: 'DESC' },
    });
    if (!otpRecord) {
      throw new BadRequestException('Invalid or expired OTP');
    }
    // Check expiry at the time of completion
    if (otpRecord.expiresAt <= new Date()) {
      throw new BadRequestException('Invalid or expired OTP');
    }
    // Mark this OTP as used and expired
    otpRecord.used = true;
    otpRecord.expiresAt = new Date();
    await this.deliveryOtpRepository.save(otpRecord);
    // Mark all other unused OTPs for this delivery as used (prevent reuse)
    await this.deliveryOtpRepository.update({ deliveryId, used: false }, { used: true, expiresAt: new Date() });

    const delivery = await this.deliveryRepository.findOne({ where: { id: deliveryId }, relations: ['order'] });
    if (!delivery) throw new NotFoundException('Delivery not found');

    delivery.status = DeliveryStatus.DELIVERED;
    delivery.dropoffTime = new Date();
    delivery.isCompleted = true;
    // Before saving delivery, ensure orderId is set if order is present
    if (delivery && !delivery.orderId && delivery.order) {
      delivery.orderId = delivery.order.id;
    }
    await this.safeSaveDelivery(delivery);

    // Update order status to DELIVERED and set completedAt
    if (delivery.order) {
      delivery.order.status = OrderStatus.DELIVERED;
      delivery.order.completedAt = delivery.dropoffTime;
      await this.orderRepository.save(delivery.order);
    }

    // Reload order with delivery relation
    const updatedOrder = await this.orderRepository.findOne({
      where: { id: delivery.order.id },
      relations: ['delivery'],
    });

    return {
      message: 'Delivery completed successfully',
      order: updatedOrder,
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

  /**
   * Resend the OTP for starting a delivery (start trip)
   */
  async resendStartDeliveryOtp(deliveryId: string, driverId: string) {
    const delivery = await this.deliveryRepository.findOne({ where: { id: deliveryId }, relations: ['order'] });
    if (!delivery) throw new NotFoundException('Delivery not found');
    
    console.log('Resend OTP Debug:', {
      deliveryId,
      providedDriverId: driverId,
      deliveryDriverId: delivery.driverId,
      deliveryStatus: delivery.status,
      orderId: delivery.orderId
    });
    
    // Ensure driver can only resend OTP for their own delivery
    if (delivery.driverId !== driverId) throw new BadRequestException('Not your delivery');

    // Find the latest unused OTP for this delivery
    const otpRecord = await this.deliveryOtpRepository.findOne({
      where: { deliveryId, used: false },
      order: { expiresAt: 'DESC' },
    });
    if (!otpRecord) throw new BadRequestException('No OTP to resend. Start the delivery first.');

    // Extend expiry
    const newExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min from now
    otpRecord.expiresAt = newExpiresAt;
    await this.deliveryOtpRepository.save(otpRecord);

    // Determine trip type and receiver
    const { tripType, destinations } = delivery.order;
    const senderPhone = delivery.order.senderPhone;
    let receiverPhone;
    let receiverName;
    let usedDestinationIndex: number | null = null;

    if (tripType === 'MULTI_DESTINATION' && Array.isArray(destinations) && destinations.length > 0) {
      // Find first destination that is not delivered/completed
      const pendingIdx = destinations.findIndex(dest =>
        (dest.deliveryStatus || dest.status || '').toUpperCase() !== 'DELIVERED'
      );
      if (pendingIdx === -1) {
        throw new BadRequestException('All destinations already delivered');
      }
      const dest = destinations[pendingIdx];
      receiverPhone = dest.recipientPhoneNumber;
      receiverName = dest.recipientFullName;
      usedDestinationIndex = pendingIdx;
    } else {
      receiverPhone = (delivery.order as any).receiverPhone || delivery.order.senderPhone;
      receiverName = (delivery.order as any).receiverName || delivery.order.senderName;
      usedDestinationIndex = null;
    }

    // Resend SMS to both sender and receiver
    const message = `Your OTP to start the trip is: ${otpRecord.otp}`;
    await this.notificationService.sendSms(senderPhone, message, otpRecord.otp);
    if (receiverPhone && receiverPhone !== senderPhone) {
      await this.notificationService.sendSms(receiverPhone, message, otpRecord.otp);
    }

    return {
      message: 'OTP resent to sender and receiver',
      expiresAt: newExpiresAt,
      deliveryId,
      otp: otpRecord.otp,
      receiverPhone,
      senderPhone,
      receiverName,
      destinationIndex: usedDestinationIndex,
    };
  }

  async createDeliveryForDriverInitiatedOrder(order: Order, driverId: string): Promise<Delivery> {
    // Check if delivery already exists for this order
    const existing = await this.deliveryRepository.findOne({ where: { orderId: order.id } });
    if (existing) return existing;

    // Find driver
    const driver = await this.driverRepository.findOne({ where: { id: driverId, isActive: true }, relations: ['vehicles'] });
    if (!driver) throw new BadRequestException('Driver not found or not active');

    // Create delivery
    const delivery = this.deliveryRepository.create({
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
    await this.deliveryRepository.save(delivery);

    // Update order status
    order.status = OrderStatus.ACCEPTED;
    await this.orderRepository.save(order);

    return delivery;
  }

  private async safeSaveDelivery(delivery: Delivery) {
    if (!delivery.orderId && delivery.order) {
      delivery.orderId = delivery.order.id;
    }
    if (!delivery.orderId) {
      throw new BadRequestException('Cannot save delivery: orderId is missing and order relation is not loaded.');
    }
    return this.deliveryRepository.save(delivery);
  }

  async checkExistingOtp(deliveryId: string) {
    const existingOtp = await this.deliveryOtpRepository.findOne({
      where: { deliveryId, used: false },
      order: { expiresAt: 'DESC' },
    });
    return existingOtp;
  }

  /**
   * Fetch all deliveries for a driver with status DELIVERED and calculate earnings
   */
  async getDeliveredDeliveriesAndEarningsForDriver(driverId: string) {
    const deliveries = await this.deliveryRepository.find({
      where: { driverId, status: DeliveryStatus.DELIVERED },
    });
    const totalEarnings = deliveries.reduce((sum, d) => sum + Number(d.driverEarnings || 0), 0);
    const totalDeliveries = deliveries.length;
    const averageEarnings = totalDeliveries > 0 ? totalEarnings / totalDeliveries : 0;
    return {
      deliveries,
      totalEarnings,
      totalDeliveries,
      averageEarnings,
    };
  }

  /**
   * Fetch all DELIVERED deliveries for a driver, join order, and calculate earnings from order.finalAmount
   */
  async getDeliveredDeliveriesAndOrderEarningsForDriver(driverId: string) {
    const deliveries = await this.deliveryRepository.find({
      where: { driverId, status: DeliveryStatus.DELIVERED },
      relations: ['order'],
    });
    const totalEarnings = deliveries.reduce((sum, d) => sum + Number(d.order?.finalAmount || 0), 0);
    const totalDeliveries = deliveries.length;
    const averageEarnings = totalDeliveries > 0 ? totalEarnings / totalDeliveries : 0;
    return {
      deliveries,
      totalEarnings,
      totalDeliveries,
      averageEarnings,
    };
  }
}
