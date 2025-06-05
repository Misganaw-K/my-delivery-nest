import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Driver } from './entities/driver.entity';
import { Delivery } from '../delivery/entities/delivery.entity';
import { User } from '../user/entities/user.entity';
import { Vehicle } from '../vehicle/entities/vehicle.entity';
import { CreateDriverDto } from './dto/create-driver.dto';
import { UpdateDriverDto } from './dto/update-driver.dto';
import { UserRole } from '../../common/enums/user-role.enum';
import { PasswordService } from '../auth/services/password.service';
import { VehicleStatus } from '../../common/enums/vehicle-status.enum';

@Injectable()
export class DriverService {
  constructor(
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    @InjectRepository(Delivery)
    private readonly deliveryRepository: Repository<Delivery>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Vehicle)
    private readonly vehicleRepository: Repository<Vehicle>,
    private readonly passwordService: PasswordService,
  ) {}

  async findAll(page: number = 1, limit: number = 10) {
    const [drivers, total] = await this.driverRepository.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return {
      data: drivers,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getAdminDashboardData(page: number = 1, limit: number = 10) {
    const [drivers, total] = await this.driverRepository.findAndCount({
      relations: ['vehicles', 'deliveries'],
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    const driverStats = drivers.map(driver => {
      const totalDeliveries = driver.deliveries.length;
      const completedDeliveries = driver.deliveries.filter(delivery => delivery.isCompleted).length;
      const totalEarnings = driver.deliveries
        .filter(delivery => delivery.isCompleted)
        .reduce((sum, delivery) => sum + (delivery.driverEarnings || 0), 0);

      return {
        id: driver.id,
        fullName: driver.fullName,
        phoneNumber: driver.phoneNumber,
        email: driver.email,
        totalDeliveries,
        completedDeliveries,
        totalEarnings,
        averageEarnings: completedDeliveries > 0 ? totalEarnings / completedDeliveries : 0,
        vehicles: driver.vehicles.map(vehicle => ({
          id: vehicle.id,
          vehicleType: vehicle.vehicleType,
          licensePlate: vehicle.licensePlate,
          status: vehicle.status,
        })),
        joinedAt: driver.createdAt,
      };
    });

    return {
      data: driverStats,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findByPhone(phoneNumber: string) {
    return this.driverRepository.findOne({ where: { phoneNumber } });
  }

  async findById(id: string) {
    const driver = await this.driverRepository.findOne({
      where: { id },
      relations: ['vehicles', 'deliveries'],
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    return driver;
  }

  async createDriver(createDriverDto: CreateDriverDto): Promise<Driver> {
    // Check if user with email exists
    const existingUser = await this.userRepository.findOne({
      where: { email: createDriverDto.email },
    });

    if (existingUser) {
      throw new BadRequestException('User with this email already exists');
    }

    // Check if driver with phone exists
    const existingDriver = await this.driverRepository.findOne({
      where: { phoneNumber: createDriverDto.phoneNumber },
    });

    if (existingDriver) {
      throw new BadRequestException('Driver with this phone number already exists');
    }

    // Create user with DRIVER role
    const hashedPassword = await this.passwordService.hashPassword(createDriverDto.password);
    
    const user = this.userRepository.create({
      email: createDriverDto.email,
      phoneNumber: createDriverDto.phoneNumber,
      fullName: createDriverDto.fullName,
      password: hashedPassword,
      role: UserRole.DRIVER,
      isEmailVerified: true, // Auto-verify for admin registration
      isPhoneVerified: true, // Auto-verify for admin registration
      isActive: createDriverDto.isActive ?? true,
      address: createDriverDto.address,
      latitude: createDriverDto.latitude,
      longitude: createDriverDto.longitude,
    });

    await this.userRepository.save(user);

    // Create driver record
    const driver = this.driverRepository.create({
      user,
      phoneNumber: createDriverDto.phoneNumber,
      fullName: createDriverDto.fullName,
      email: createDriverDto.email,
      isPhoneVerified: true,
      isActive: createDriverDto.isActive ?? true,
      address: createDriverDto.address,
      latitude: createDriverDto.latitude,
      longitude: createDriverDto.longitude,
      isAvailable: false, // Default to unavailable until approved
      currentLatitude: createDriverDto.latitude,
      currentLongitude: createDriverDto.longitude,
    });

    await this.driverRepository.save(driver);

    // Create vehicle record if provided
    if (createDriverDto.vehicle) {
      const vehicle = this.vehicleRepository.create({
        ...createDriverDto.vehicle,
        driver,
        status: VehicleStatus.APPROVED, // Auto-approve for admin registration
      });

      await this.vehicleRepository.save(vehicle);
    }

    return this.driverRepository.findOne({
      where: { id: driver.id },
      relations: ['user', 'vehicles'],
    });
  }

  async update(id: string, data: Partial<Driver>) {
    const driver = await this.findById(id);
    Object.assign(driver, data);
    return this.driverRepository.save(driver);
  }

  async getDeliveryHistory(driverId: string, page = 1, limit = 10) {
    const query = this.deliveryRepository
      .createQueryBuilder("delivery")
      .leftJoinAndSelect("delivery.order", "order")
      .leftJoinAndSelect("order.customer", "customer")
      .where("delivery.driverId = :driverId", { driverId })
      .orderBy("delivery.createdAt", "DESC")
      .skip((page - 1) * limit)
      .take(limit);

    const [deliveries, total] = await query.getManyAndCount();

    // Calculate driver statistics
    const stats = await this.getDriverStats(driverId);

    return {
      deliveries,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      stats,
    };
  }

  async getDriverStats(driverId: string) {
    const [totalDeliveries, completedDeliveries, totalEarnings, averageRating] = await Promise.all([
      this.deliveryRepository.count({ where: { driverId } }),
      this.deliveryRepository.count({ where: { driverId, isCompleted: true } }),
      this.deliveryRepository
        .createQueryBuilder("delivery")
        .select("SUM(delivery.driverEarnings)", "total")
        .where("delivery.driverId = :driverId", { driverId })
        .andWhere("delivery.isCompleted = :isCompleted", { isCompleted: true })
        .getRawOne()
        .then((result) => Number.parseFloat(result.total) || 0),
      // You can add rating calculation here if you have a rating system
      0,
    ]);

    return {
      totalDeliveries,
      completedDeliveries,
      totalEarnings,
      averageEarnings: completedDeliveries > 0 ? totalEarnings / completedDeliveries : 0,
      averageRating,
    };
  }

  async updateLocation(driverId: string, latitude: number, longitude: number) {
    const driver = await this.findById(driverId);
    driver.latitude = latitude;
    driver.longitude = longitude;
    return this.driverRepository.save(driver);
  }

  async getVehicles(driverId: string) {
    const driver = await this.driverRepository.findOne({
      where: { id: driverId },
      relations: ['vehicles'],
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    return driver.vehicles;
  }

  async delete(id: string): Promise<void> {
    const driver = await this.findById(id);
    await this.driverRepository.remove(driver);
  }

  async updateApprovalStatus(id: string, isApproved: boolean) {
    const driver = await this.findById(id);
    driver.isActive = isApproved;
    return this.driverRepository.save(driver);
  }

  async approveDriverWithVehicle(id: string) {
    const driver = await this.findById(id);
    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    // Get driver's vehicle
    const vehicle = await this.vehicleRepository.findOne({
      where: { driverId: id }
    });

    if (!vehicle) {
      throw new NotFoundException('Vehicle not found for this driver');
    }

    // Update driver status
    driver.isActive = true;
    await this.driverRepository.save(driver);

    // Update vehicle status
    vehicle.status = VehicleStatus.APPROVED;
    vehicle.rejectionReason = null;
    await this.vehicleRepository.save(vehicle);

    return {
      message: 'Driver and vehicle approved successfully',
      driver: {
        id: driver.id,
        fullName: driver.fullName,
        phoneNumber: driver.phoneNumber,
        isActive: driver.isActive
      },
      vehicle: {
        id: vehicle.id,
        vehicleType: vehicle.vehicleType,
        brand: vehicle.brand,
        model: vehicle.model,
        licensePlate: vehicle.licensePlate,
        status: vehicle.status
      }
    };
  }
} 