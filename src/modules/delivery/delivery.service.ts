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
    limit = 1000  // Increased to return all orders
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
    // Ensure driver is online before proceeding (already enforced)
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

    // Only fetch orders in PENDING status (already enforced in query below)
    // Fetch available orders
    const availableOrders = await this.orderRepository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.customer", "customer")
      .leftJoin("order.deliveries", "delivery")
      .where("order.status = :status", { status: OrderStatus.PENDING }) // Only PENDING orders
      .andWhere("delivery.id IS NULL") // Only orders with no assigned delivery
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

    // Return all filtered orders (no pagination)
    const total = filteredOrders.length;

    return {
      orders: filteredOrders.map(({ distance, ...order }) => ({
        ...order,
        distance: Number(distance?.toFixed(2)),
        estimatedDuration: Math.round(distance * 3),
      })),
      pagination: {
        total,
        page: 1,
        limit: total,
        totalPages: 1,
      },
      reason: total === 0 ? "No available orders found. Check: driver balance, vehicle type, location radius, or order availability." : undefined
    };
  }

  async acceptOrder(orderId: string, driverId: string): Promise<any> {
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
      // 2. Check for existing deliveries for this order
      const existingDeliveries = await manager.getRepository(Delivery).find({
        where: { orderId: order.id }
      });
      if (existingDeliveries.length > 0) {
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

      // Handle multi-destination orders
      if (order.tripType === 'MULTI_DESTINATION' && order.destinations && order.destinations.length > 0) {
        console.log(`Creating ${order.destinations.length} deliveries for multi-destination order`);
        
        // Create separate delivery for each destination
        const deliveries = [];
        for (let i = 0; i < order.destinations.length; i++) {
          const destination = order.destinations[i];
          console.log(`Creating delivery for destination ${i}:`, destination);
          
          const delivery = manager.getRepository(Delivery).create({
            orderId: order.id,
            driverId: driver.id,
            status: DeliveryStatus.ACCEPTED,
            acceptedAt: new Date(),
            pickupLatitude: order.pickupLatitude,
            pickupLongitude: order.pickupLongitude,
            dropoffLatitude: destination.latitude || order.deliveryLatitude,
            dropoffLongitude: destination.longitude || order.deliveryLongitude,
            driverEarnings: Number(this.calculateDriverEarnings(order.finalAmount / order.destinations.length).toFixed(2)), // Split earnings
            destinationProgress: [],
            isReturnTrip: false,
            destinationIndex: i, // Track which destination this delivery is for
          });
          const savedDelivery = await manager.getRepository(Delivery).save(delivery);
          // Include the specific destination address for this delivery
          const deliveryWithDestination = {
            ...savedDelivery,
            order: {
              ...order,
              deliveryAddress: destination.address, // Override with specific destination address
              deliveryLatitude: destination.latitude || order.deliveryLatitude,
              deliveryLongitude: destination.longitude || order.deliveryLongitude,
              // Include destination details for reference
              destinationDetails: destination
            }
          };
          deliveries.push(deliveryWithDestination);
          
          // Update destination status to ACCEPTED (using only 'status' field)
          if (order.destinations[i]) {
            order.destinations[i].status = 'ACCEPTED';
          }
        }
        
        // Update order status
        order.status = OrderStatus.ACCEPTED;
        await manager.getRepository(Order).save(order);
        
        console.log(`Created ${deliveries.length} deliveries for order ${orderId}`);
        
        // Return all deliveries with order populated (uniform response)
        return { 
          deliveries,
          message: `Order accepted. Created ${deliveries.length} deliveries for ${order.destinations.length} destinations.`
        };
      } else if (order.tripType === 'ROUND_TRIP') {
        // Handle round trip orders - create 2 deliveries (outbound + return)
        console.log(`Creating 2 deliveries for round trip order`);
        
        const deliveries = [];
        const halfEarnings = Number(this.calculateDriverEarnings(order.finalAmount / 2).toFixed(2));
        
        // First Delivery: Outbound Journey (pickup → delivery address)
        const outboundDelivery = manager.getRepository(Delivery).create({
          orderId: order.id,
          driverId: driver.id,
          status: DeliveryStatus.ACCEPTED,
          acceptedAt: new Date(),
          pickupLatitude: order.pickupLatitude,
          pickupLongitude: order.pickupLongitude,
          dropoffLatitude: order.deliveryLatitude,
          dropoffLongitude: order.deliveryLongitude,
          driverEarnings: halfEarnings,
          destinationProgress: [],
          isReturnTrip: false,
          destinationIndex: null,
        });
        const savedOutboundDelivery = await manager.getRepository(Delivery).save(outboundDelivery);
        deliveries.push({ ...savedOutboundDelivery, order });
        
        // Second Delivery: Return Journey (delivery address → pickup address)
        const returnDelivery = manager.getRepository(Delivery).create({
          orderId: order.id,
          driverId: driver.id,
          status: DeliveryStatus.ACCEPTED,
          acceptedAt: new Date(),
          pickupLatitude: order.deliveryLatitude, // Swapped: start from delivery address
          pickupLongitude: order.deliveryLongitude,
          dropoffLatitude: order.pickupLatitude, // Swapped: end at pickup address
          dropoffLongitude: order.pickupLongitude,
          driverEarnings: halfEarnings,
          destinationProgress: [],
          isReturnTrip: true,
          destinationIndex: null,
        });
        const savedReturnDelivery = await manager.getRepository(Delivery).save(returnDelivery);
        deliveries.push({ ...savedReturnDelivery, order });
        
        // Update order status
        order.status = OrderStatus.ACCEPTED;
        await manager.getRepository(Order).save(order);
        
        console.log(`Created 2 deliveries for round trip order ${orderId}`);
        
        // Return both deliveries with order populated
        return { 
          deliveries,
          message: `Round trip order accepted. Created 2 deliveries (outbound + return).`
        };
      } else {
        // Single destination order - create one delivery
        const delivery = manager.getRepository(Delivery).create({
          orderId: order.id,
          driverId: driver.id,
          status: DeliveryStatus.ACCEPTED,
          acceptedAt: new Date(),
          pickupLatitude: order.pickupLatitude,
          pickupLongitude: order.pickupLongitude,
          dropoffLatitude: order.deliveryLatitude,
          dropoffLongitude: order.deliveryLongitude,
          driverEarnings: Number(this.calculateDriverEarnings(order.finalAmount).toFixed(2)),
          destinationProgress: [],
          isReturnTrip: false,
          destinationIndex: null, // No destination index for single destination orders
        });
        await manager.getRepository(Delivery).save(delivery);
        // Update order status
        order.status = OrderStatus.ACCEPTED;
        await manager.getRepository(Order).save(order);
        // Return delivery with order populated, wrapped in a 'delivery' property
        return { delivery: { ...delivery, order } };
      }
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

  async getDeliveryDetailById(deliveryId: string) {
    const delivery = await this.deliveryRepository.findOne({
      where: { id: deliveryId },
      relations: ['order', 'driver', 'order.customer'],
    });
  
    if (!delivery) {
      throw new NotFoundException('Delivery not found');
    }
  
    return delivery;
  }
  

  async getAllDeliveries(
    filterDto: {
      driverId?: string;
      status?: string;
      page?: number;
      limit?: number;
      search?: string;
    } = {},
  ) {
    const { driverId, status, page = 1, limit = 10, search } = filterDto;
  
    const query = this.deliveryRepository
      .createQueryBuilder('delivery')
      .leftJoinAndSelect('delivery.order', 'order')
      .leftJoinAndSelect('delivery.driver', 'driver')
      .leftJoinAndSelect('order.customer', 'customer')
      .orderBy('delivery.createdAt', 'DESC');
  
    if (driverId) {
      query.andWhere('delivery.driverId = :driverId', { driverId });
    }
  
    if (status) {
      query.andWhere('delivery.status = :status', { status });
    }
  
    if (search) {
      query.andWhere(
        `(order.pickupAddress ILIKE :search OR order.deliveryAddress ILIKE :search OR customer.fullName ILIKE :search OR driver.fullName ILIKE :search)`,
        { search: `%${search}%` },
      );
    }
  
    const [deliveries, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
  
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
      order: { destinationIndex: 'ASC' } // For multi-destination, get the first pending one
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
    console.log('=== DRIVER EARNINGS DEBUG ===');
    console.log('Input driverId:', driverId);
    
    // First, let's check if this is a user ID and find the actual driver ID
    const driver = await this.driverRepository.findOne({ 
      where: { id: driverId },
      select: ['id', 'userId']
    });
    
    if (!driver) {
      console.log('Driver not found with ID:', driverId);
      return {
        driverEarnings: 0,
        totalDeliveredOrdersAmount: 0,
        totalDeliveries: 0,
        averageEarnings: 0,
      };
    }
    
    console.log('Found driver:', { id: driver.id, userId: driver.userId });
    
    // Fetch all deliveries for this driver with status DELIVERED
    const qb = this.deliveryRepository.createQueryBuilder('delivery')
      .leftJoinAndSelect('delivery.order', 'order')
      .where('delivery.driverId = :driverId', { driverId: driver.id })
      .andWhere('delivery.status = :status', { status: 'DELIVERED' });

    if (startDate && endDate) {
      qb.andWhere('delivery.dropoffTime BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });
    }

    // Log the generated SQL query
    console.log('Generated SQL:', qb.getSql());
    console.log('Query parameters:', qb.getParameters());

    const deliveries = await qb.getMany();
    
    // Debug logging
    console.log('Total deliveries found:', deliveries.length);
    console.log('All deliveries for this driver:');
    deliveries.forEach((d, index) => {
      console.log(`  ${index + 1}. Delivery ID: ${d.id}, Order ID: ${d.orderId}, Order Amount: ${d.order?.finalAmount}, Driver Earnings: ${d.driverEarnings}, Status: ${d.status}`);
    });
    
    const driverEarnings = deliveries.reduce((sum, d) => sum + Number(d.driverEarnings || 0), 0);
    const totalDeliveredOrdersAmount = deliveries.reduce((sum, d) => {
      const orderAmount = Number(d.order?.finalAmount || 0);
      console.log(`Adding delivery ${d.id}: order.finalAmount = ${orderAmount}`);
      return sum + orderAmount;
    }, 0);
    const totalDeliveries = deliveries.length;
    const averageEarnings = totalDeliveries > 0 ? driverEarnings / totalDeliveries : 0;

    console.log('Final calculation:', {
      driverEarnings,
      totalDeliveredOrdersAmount,
      totalDeliveries,
      averageEarnings
    });
    console.log('=== END DEBUG ===');

    return {
      driverEarnings: Number(driverEarnings.toFixed(2)),
      totalDeliveredOrdersAmount: Number(totalDeliveredOrdersAmount.toFixed(2)),
      totalDeliveries,
      averageEarnings: Number(averageEarnings.toFixed(2)),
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

    // Join with order to get finalAmount
    const earnings = await this.deliveryRepository
      .createQueryBuilder("delivery")
      .leftJoinAndSelect("delivery.order", "order")
      .select(`DATE_TRUNC('${groupBy}', delivery.dropoffTime)`, "period")
      .addSelect("SUM(order.finalAmount)", "earnings")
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

  // When calculating driverEarnings, always round to two decimals
  private calculateDriverEarnings(orderAmount: number): number {
    // Driver gets 80% of delivery fee (implement your business logic)
    const deliveryFee = orderAmount * 0.15 // 15% delivery fee
    return Math.round((deliveryFee * 0.8) * 100) / 100; // Driver gets 80%, fixed 2 decimals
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
      driverEarnings: Number(this.calculateDriverEarnings(createDeliveryDto.driverEarnings || 0).toFixed(2)),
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
    delivery.driverEarnings = Number(earnings.toFixed(2));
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

  async startDelivery(deliveryId: string, driverId: string): Promise<any> {
    const delivery = await this.deliveryRepository.findOne({ where: { id: deliveryId }, relations: ['order'] });
    if (!delivery) throw new NotFoundException('Delivery not found');

    // For multi-destination orders, check if this delivery is for a specific destination
    if (delivery.order.tripType === 'MULTI_DESTINATION' && delivery.destinationIndex !== null) {
      const destination = delivery.order.destinations[delivery.destinationIndex];
      if (!destination) {
        throw new BadRequestException('Destination not found for this delivery');
      }
      
      // Check if this destination is already delivered
      if (destination.status === 'DELIVERED') {
        throw new BadRequestException('This destination has already been delivered');
      }
      
      console.log(`Starting delivery for destination ${delivery.destinationIndex}:`, destination);
    }

    // Check if delivery is already in transit and has existing OTP
    if (delivery.status === DeliveryStatus.IN_TRANSIT) {
      const existingOtp = await this.checkExistingOtp(deliveryId, delivery.destinationIndex);
      if (existingOtp) {
        // Determine receiver for existing delivery
        let receiverPhone;
        let receiverName;
        let usedDestinationIndex: number | null = null;

        if (delivery.order.tripType === 'MULTI_DESTINATION' && delivery.destinationIndex !== null) {
          const destination = delivery.order.destinations[delivery.destinationIndex];
          receiverPhone = destination.recipientPhoneNumber;
          receiverName = destination.recipientFullName;
          usedDestinationIndex = delivery.destinationIndex;
        } else {
          receiverPhone = (delivery.order as any).receiverPhone || delivery.order.senderPhone;
          receiverName = (delivery.order as any).receiverName || delivery.order.senderName;
          usedDestinationIndex = null;
        }

        return {
          delivery: {
            ...delivery,
            order: delivery.order,
            otp: existingOtp.otp,
            expiresAt: existingOtp.expiresAt,
            receiverPhone,
            senderPhone: delivery.order.senderPhone,
            receiverName,
            destinationIndex: usedDestinationIndex,
            message: 'Delivery already in transit. Using existing OTP.'
          }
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

    // Determine receiver based on delivery type
    let receiverPhone;
    let receiverName;
    let usedDestinationIndex: number | null = null;

    if (delivery.order.tripType === 'MULTI_DESTINATION' && delivery.destinationIndex !== null) {
      const destination = delivery.order.destinations[delivery.destinationIndex];
      receiverPhone = destination.recipientPhoneNumber;
      receiverName = destination.recipientFullName;
      usedDestinationIndex = delivery.destinationIndex;
      
      console.log(`Generating OTP for destination ${delivery.destinationIndex}: ${receiverName} (${receiverPhone})`);
      
      // Save OTP with destinationIndex
      await this.deliveryOtpRepository.save({
        deliveryId,
        destinationIndex: delivery.destinationIndex,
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
    await this.notificationService.sendSms(delivery.order.senderPhone, message, otp);
    if (receiverPhone && receiverPhone !== delivery.order.senderPhone) {
      await this.notificationService.sendSms(receiverPhone, message, otp);
    }
    
    return {
      delivery: {
        ...delivery,
        order: delivery.order,
        otp, // Include OTP in response for testing
        expiresAt,
        receiverPhone,
        senderPhone: delivery.order.senderPhone,
        receiverName,
        destinationIndex: usedDestinationIndex,
        message: 'Delivery started successfully. OTP sent to sender and receiver.'
      }
    };
  }

  async completeDeliveryWithOtp(deliveryId: string, otp: string, driverId: string, destinationIndex?: number): Promise<any> {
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

    // For multi-destination orders, update the specific destination status
    if (delivery.order.tripType === 'MULTI_DESTINATION' && delivery.destinationIndex !== null) {
      if (delivery.order.destinations[delivery.destinationIndex]) {
        delivery.order.destinations[delivery.destinationIndex].status = 'DELIVERED';
        console.log(`Marked destination ${delivery.destinationIndex} as DELIVERED`);
      }
      
      // Check if all destinations are delivered
      const allDelivered = delivery.order.destinations.every(dest => 
        dest.status === 'DELIVERED'
      );
      
      console.log(`All destinations delivered: ${allDelivered}`);
      console.log('Destination statuses:', delivery.order.destinations.map((d, i) => `${i}: ${d.status}`));
      
      if (allDelivered) {
        // All destinations delivered, mark order as completed
        delivery.order.status = OrderStatus.DELIVERED;
        delivery.order.completedAt = delivery.dropoffTime;
        console.log('All destinations completed. Marking order as DELIVERED.');
      }
    } else {
      // Single destination order - mark as delivered
      delivery.order.status = OrderStatus.DELIVERED;
      delivery.order.completedAt = delivery.dropoffTime;
    }

    await this.orderRepository.save(delivery.order);

    return {
      delivery: {
        ...delivery,
        order: delivery.order,
        message: 'Delivery completed successfully',
        completedAt: delivery.dropoffTime,
        status: delivery.status,
      }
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
      orderId: delivery.orderId,
      destinationIndex: delivery.destinationIndex
    });
    
    // Ensure driver can only resend OTP for their own delivery
    if (delivery.driverId !== driverId) throw new BadRequestException('Not your delivery');

    // Find the latest unused OTP for this delivery and destinationIndex
    const otpRecord = await this.deliveryOtpRepository.findOne({
      where: { 
        deliveryId, 
        used: false,
        destinationIndex: delivery.destinationIndex 
      },
      order: { expiresAt: 'DESC' },
    });
    if (!otpRecord) throw new BadRequestException('No OTP to resend. Start the delivery first.');

    // Extend expiry
    const newExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min from now
    otpRecord.expiresAt = newExpiresAt;
    await this.deliveryOtpRepository.save(otpRecord);

    // Determine receiver based on delivery type
    let receiverPhone;
    let receiverName;
    let usedDestinationIndex: number | null = null;

    if (delivery.order.tripType === 'MULTI_DESTINATION' && delivery.destinationIndex !== null) {
      const destination = delivery.order.destinations[delivery.destinationIndex];
      receiverPhone = destination.recipientPhoneNumber;
      receiverName = destination.recipientFullName;
      usedDestinationIndex = delivery.destinationIndex;
      
      console.log(`Resending OTP for destination ${delivery.destinationIndex}: ${receiverName} (${receiverPhone})`);
    } else {
      receiverPhone = (delivery.order as any).receiverPhone || delivery.order.senderPhone;
      receiverName = (delivery.order as any).receiverName || delivery.order.senderName;
      usedDestinationIndex = null;
    }

    // Resend SMS to both sender and receiver
    const message = `Your OTP to start the trip is: ${otpRecord.otp}`;
    await this.notificationService.sendSms(delivery.order.senderPhone, message, otpRecord.otp);
    if (receiverPhone && receiverPhone !== delivery.order.senderPhone) {
      await this.notificationService.sendSms(receiverPhone, message, otpRecord.otp);
    }

    return {
      message: 'OTP resent to sender and receiver',
      expiresAt: newExpiresAt,
      deliveryId,
      otp: otpRecord.otp,
      receiverPhone,
      senderPhone: delivery.order.senderPhone,
      receiverName,
      destinationIndex: usedDestinationIndex,
    };
  }

  async createDeliveryForDriverInitiatedOrder(order: Order, driverId: string): Promise<any> {
    // Check if deliveries already exist for this order
    const existingDeliveries = await this.deliveryRepository.find({ where: { orderId: order.id } });
    
    // For round trip orders, we expect 2 deliveries
    if (order.tripType === 'ROUND_TRIP') {
      if (existingDeliveries.length >= 2) {
        return { 
          deliveries: existingDeliveries.map(d => ({ ...d, order })),
          message: 'Round trip deliveries already exist'
        };
      }
    } else if (existingDeliveries.length > 0) {
      // For non-round trip orders, return existing if any exist
      return existingDeliveries.length === 1 
        ? { delivery: { ...existingDeliveries[0], order } }
        : { deliveries: existingDeliveries.map(d => ({ ...d, order })) };
    }

    // Find driver
    const driver = await this.driverRepository.findOne({ where: { id: driverId, isActive: true }, relations: ['vehicles'] });
    if (!driver) throw new BadRequestException('Driver not found or not active');

    // Handle multi-destination orders
    if (order.tripType === 'MULTI_DESTINATION' && order.destinations && order.destinations.length > 0) {
      console.log(`Creating ${order.destinations.length} deliveries for driver-initiated multi-destination order`);
      
      // Create separate delivery for each destination
      const deliveries = [];
      for (let i = 0; i < order.destinations.length; i++) {
        const destination = order.destinations[i];
        console.log(`Creating delivery for destination ${i}:`, destination);
        
        const delivery = this.deliveryRepository.create({
          orderId: order.id,
          driverId: driver.id,
          status: DeliveryStatus.ACCEPTED,
          acceptedAt: new Date(),
          pickupLatitude: order.pickupLatitude,
          pickupLongitude: order.pickupLongitude,
          dropoffLatitude: destination.latitude || order.deliveryLatitude,
          dropoffLongitude: destination.longitude || order.deliveryLongitude,
          driverEarnings: Number(this.calculateDriverEarnings(order.finalAmount / order.destinations.length).toFixed(2)), // Split earnings
          destinationProgress: [],
          isReturnTrip: false,
          destinationIndex: i, // Track which destination this delivery is for
        });
        const savedDelivery = await this.deliveryRepository.save(delivery);
        // Include the specific destination address for this delivery
        const deliveryWithDestination = {
          ...savedDelivery,
          order: {
            ...order,
            deliveryAddress: destination.address, // Override with specific destination address
            deliveryLatitude: destination.latitude || order.deliveryLatitude,
            deliveryLongitude: destination.longitude || order.deliveryLongitude,
            // Include destination details for reference
            destinationDetails: destination
          }
        };
        deliveries.push(deliveryWithDestination);
        
        // Update destination status to ACCEPTED (using only 'status' field)
        if (order.destinations[i]) {
          order.destinations[i].status = 'ACCEPTED';
        }
      }
      
      // Update order status
      order.status = OrderStatus.ACCEPTED;
      await this.orderRepository.save(order);
      
      console.log(`Created ${deliveries.length} deliveries for driver-initiated order ${order.id}`);
      
      // Return all deliveries with order populated
      return { 
        deliveries,
        message: `Driver-initiated order created. Created ${deliveries.length} deliveries for ${order.destinations.length} destinations.`
      };
    } else if (order.tripType === 'ROUND_TRIP') {
      // Handle round trip driver-initiated orders - create 2 deliveries (outbound + return)
      console.log(`Creating 2 deliveries for driver-initiated round trip order`);
      
      const deliveries = [];
      const halfEarnings = Number(this.calculateDriverEarnings(order.finalAmount / 2).toFixed(2));
      
      // First Delivery: Outbound Journey (pickup → delivery address)
      const outboundDelivery = this.deliveryRepository.create({
        orderId: order.id,
        driverId: driver.id,
        status: DeliveryStatus.ACCEPTED,
        acceptedAt: new Date(),
        pickupLatitude: order.pickupLatitude,
        pickupLongitude: order.pickupLongitude,
        dropoffLatitude: order.deliveryLatitude,
        dropoffLongitude: order.deliveryLongitude,
        driverEarnings: halfEarnings,
        destinationProgress: [],
        isReturnTrip: false,
        destinationIndex: null,
      });
      const savedOutboundDelivery = await this.deliveryRepository.save(outboundDelivery);
      deliveries.push({ ...savedOutboundDelivery, order });
      
      // Second Delivery: Return Journey (delivery address → pickup address)
      const returnDelivery = this.deliveryRepository.create({
        orderId: order.id,
        driverId: driver.id,
        status: DeliveryStatus.ACCEPTED,
        acceptedAt: new Date(),
        pickupLatitude: order.deliveryLatitude, // Swapped: start from delivery address
        pickupLongitude: order.deliveryLongitude,
        dropoffLatitude: order.pickupLatitude, // Swapped: end at pickup address
        dropoffLongitude: order.pickupLongitude,
        driverEarnings: halfEarnings,
        destinationProgress: [],
        isReturnTrip: true,
        destinationIndex: null,
      });
      const savedReturnDelivery = await this.deliveryRepository.save(returnDelivery);
      deliveries.push({ ...savedReturnDelivery, order });
      
      // Update order status
      order.status = OrderStatus.ACCEPTED;
      await this.orderRepository.save(order);
      
      console.log(`Created 2 deliveries for driver-initiated round trip order ${order.id}`);
      
      // Return both deliveries with order populated
      return { 
        deliveries,
        message: `Driver-initiated round trip order created. Created 2 deliveries (outbound + return).`
      };
    } else {
      // Single destination order - create one delivery
      const delivery = this.deliveryRepository.create({
        orderId: order.id,
        driverId: driver.id,
        status: DeliveryStatus.ACCEPTED,
        acceptedAt: new Date(),
        pickupLatitude: order.pickupLatitude,
        pickupLongitude: order.pickupLongitude,
        dropoffLatitude: order.deliveryLatitude,
        dropoffLongitude: order.deliveryLongitude,
        driverEarnings: Number(this.calculateDriverEarnings(order.finalAmount).toFixed(2)),
        destinationProgress: [],
        isReturnTrip: false,
        destinationIndex: null, // No destination index for single destination orders
      });
      await this.deliveryRepository.save(delivery);

      // Update order status
      order.status = OrderStatus.ACCEPTED;
      await this.orderRepository.save(order);

      return { delivery: { ...delivery, order } };
    }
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

  async checkExistingOtp(deliveryId: string, destinationIndex?: number) {
    const query = this.deliveryOtpRepository.createQueryBuilder('otp')
      .where('otp.deliveryId = :deliveryId', { deliveryId });

    if (destinationIndex !== undefined) {
      query.andWhere('otp.destinationIndex = :destinationIndex', { destinationIndex });
    }

    query.andWhere('otp.used = :used', { used: false });
    query.orderBy('otp.expiresAt', 'DESC');
    query.limit(1);

    const existingOtp = await query.getOne();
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
      totalEarnings: Number(totalEarnings.toFixed(2)),
      totalDeliveries,
      averageEarnings: Number(averageEarnings.toFixed(2)),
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
      totalEarnings: Number(totalEarnings.toFixed(2)),
      totalDeliveries,
      averageEarnings: Number(averageEarnings.toFixed(2)),
    };
  }

  /**
   * Get the total price (finalAmount) of all delivered orders for a driver
   */
  async getDeliveredOrdersTotalAmount(driverId: string): Promise<{ totalAmount: number }> {
    const deliveries = await this.deliveryRepository.find({
      where: { driverId, status: DeliveryStatus.DELIVERED },
      relations: ['order'],
    });
    const totalAmount = deliveries.reduce((sum, d) => sum + Number(d.order?.finalAmount || 0), 0);
    return { totalAmount: Number(totalAmount.toFixed(2)) };
  }

  /**
   * Get all deliveries for a specific order (useful for multi-destination orders)
   */
  async getDeliveriesForOrder(orderId: string): Promise<Delivery[]> {
    const deliveries = await this.deliveryRepository.find({
      where: { orderId },
      relations: ['order'],
      order: { destinationIndex: 'ASC' }
    });
    return deliveries;
  }

  /**
   * Get the next pending delivery for a multi-destination order
   */
  async getNextPendingDeliveryForOrder(orderId: string): Promise<Delivery | null> {
    const deliveries = await this.deliveryRepository.find({
      where: { 
        orderId,
        status: DeliveryStatus.ACCEPTED // Not yet started
      },
      relations: ['order'],
      order: { destinationIndex: 'ASC' }
    });
    
    return deliveries.length > 0 ? deliveries[0] : null;
  }

  /**
   * Get delivery status for a specific destination in a multi-destination order
   */
  async getDeliveryStatusForDestination(orderId: string, destinationIndex: number): Promise<{
    delivery: Delivery | null;
    destination: any;
    status: string;
  }> {
    const delivery = await this.deliveryRepository.findOne({
      where: { 
        orderId,
        destinationIndex 
      },
      relations: ['order']
    });

    if (!delivery) {
      return {
        delivery: null,
        destination: null,
        status: 'NOT_FOUND'
      };
    }

    const destination = delivery.order.destinations[destinationIndex];
    
    return {
      delivery,
      destination,
      status: delivery.status
    };
  }

  /**
   * Get driver earnings summary - both driver earnings and total delivered orders amount
   */
  async getDriverEarningsSummary(driverId: string): Promise<{
    driverEarnings: number;
    totalDeliveredOrdersAmount: number;
    totalDeliveries: number;
  }> {
    const deliveries = await this.deliveryRepository.find({
      where: { driverId, status: DeliveryStatus.DELIVERED },
      relations: ['order'],
    });
    
    const driverEarnings = deliveries.reduce((sum, d) => sum + Number(d.driverEarnings || 0), 0);
    const totalDeliveredOrdersAmount = deliveries.reduce((sum, d) => sum + Number(d.order?.finalAmount || 0), 0);
    const totalDeliveries = deliveries.length;
    
    return {
      driverEarnings: Number(driverEarnings.toFixed(2)),
      totalDeliveredOrdersAmount: Number(totalDeliveredOrdersAmount.toFixed(2)),
      totalDeliveries,
    };
  }
}
