import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';
import { Driver } from './entities/driver.entity';
import { Delivery } from '../delivery/entities/delivery.entity';
import { User } from '../user/entities/user.entity';
import { Vehicle } from '../vehicle/entities/vehicle.entity';
import { CreateDriverDto } from './dto/create-driver.dto';
import { UpdateDriverDto } from './dto/update-driver.dto';
import { UserRole } from '../../common/enums/user-role.enum';
import { DriverStatus } from '../../common/enums/driver-status.enum';
import { VehicleStatus } from '../../common/enums/vehicle-status.enum';
import { DeliveryStatus } from '../../common/enums/delivery-status.enum';
import * as bcrypt from 'bcrypt';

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
  ) {}

  async findAll(page: number = 1, limit: number = 10) {
    const [drivers, total] = await this.driverRepository.findAndCount({
      relations: ['vehicles', 'user'],
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return {
      drivers,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getAdminDashboardData(page: number = 1, limit: number = 10) {
    const [drivers, total] = await this.driverRepository.findAndCount({
      relations: ['vehicles', 'user'],
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    const [
      totalActive,
      totalInactive,
      totalPending,
      totalApproved
    ] = await Promise.all([
      this.driverRepository.count({ where: { isActive: true } }),
      this.driverRepository.count({ where: { isActive: false } }),
      this.driverRepository.count({ where: { approvalStatus: DriverStatus.PENDING } }),
      this.driverRepository.count({ where: { approvalStatus: DriverStatus.APPROVED } }),
    ]);

    return {
      drivers: drivers.map(driver => ({
        id: driver.id,
        fullName: driver.fullName,
        email: driver.user.email,
        phoneNumber: driver.phoneNumber,
        isActive: driver.isActive,
        approvalStatus: driver.approvalStatus,
        vehicles: driver.vehicles,
        createdAt: driver.createdAt,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      stats: {
        totalActive,
        totalInactive,
        totalPending,
        totalApproved,
        total,
      },
    };
  }

  async findByPhone(phoneNumber: string) {
    return this.driverRepository.findOne({ where: { phoneNumber } });
  }

  async findByUserId(userId: string): Promise<Driver> {
    const driver = await this.driverRepository.findOne({
      where: { userId },
      relations: ['vehicles', 'user'],
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    return driver;
  }

  async findById(id: string): Promise<Driver> {
    const driver = await this.driverRepository.findOne({
      where: { id },
      relations: ['vehicles', 'user'],
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    return driver;
  }

  async createDriver(createDriverDto: CreateDriverDto): Promise<Driver> {
    // Check if email already exists
    const existingUser = await this.userRepository.findOne({
      where: { email: createDriverDto.email },
    });

    if (existingUser) {
      throw new BadRequestException('Email already exists');
    }

    // Create user account
    const hashedPassword = await bcrypt.hash('defaultPassword123', 10); // You should implement proper password handling
    const user = this.userRepository.create({
      email: createDriverDto.email,
      password: hashedPassword,
      role: UserRole.DRIVER,
    });
    await this.userRepository.save(user);

    // Create driver profile
    const driver = this.driverRepository.create({
      userId: user.id,
      fullName: createDriverDto.fullName,
      phoneNumber: createDriverDto.phoneNumber,
      dateOfBirth: new Date(createDriverDto.dateOfBirth),
      address: createDriverDto.address,
      latitude: createDriverDto.latitude,
      longitude: createDriverDto.longitude,
      driverPhoto: createDriverDto.driverPhoto,
      isActive: createDriverDto.isActive ?? true,
      emergencyContactName: createDriverDto.emergencyContactName,
      emergencyContactPhoneNumber: createDriverDto.emergencyContactPhoneNumber,
    });

    return await this.driverRepository.save(driver);
  }

  async update(id: string, updateDriverDto: UpdateDriverDto): Promise<Driver> {
    const driver = await this.findById(id);

    if (updateDriverDto.email) {
      const existingUser = await this.userRepository.findOne({
        where: { email: updateDriverDto.email, id: Not(driver.userId) },
      });

      if (existingUser) {
        throw new BadRequestException('Email already exists');
      }

      await this.userRepository.update(driver.userId, { email: updateDriverDto.email });
    }

    Object.assign(driver, {
   
      fullName: updateDriverDto.fullName,
      phoneNumber: updateDriverDto.phoneNumber,
      dateOfBirth: updateDriverDto.dateOfBirth ? new Date(updateDriverDto.dateOfBirth) : undefined,
      address: updateDriverDto.address,
      latitude: updateDriverDto.latitude,
      longitude: updateDriverDto.longitude,
      driverPhoto: updateDriverDto.driverPhoto,
      isActive: updateDriverDto.isActive,
      emergencyContactName: updateDriverDto.emergencyContactName,
      emergencyContactPhoneNumber: updateDriverDto.emergencyContactPhoneNumber,
     
    });

    return await this.driverRepository.save(driver);
  }

  async getDeliveryHistory(id: string, page: number = 1, limit: number = 10) {
    const driver = await this.findById(id);
    
    const [deliveries, total] = await this.deliveryRepository.findAndCount({
      where: { driverId: id },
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

  async getDriverStats(id: string) {
    const driver = await this.findById(id);
    
    const [
      totalDeliveries,
      completedDeliveries,
      cancelledDeliveries,
      totalEarnings
    ] = await Promise.all([
      this.deliveryRepository.count({ where: { driverId: id } }),
      this.deliveryRepository.count({ where: { driverId: id, status: DeliveryStatus.COMPLETED } }),
      this.deliveryRepository.count({ where: { driverId: id, status: DeliveryStatus.CANCELLED } }),
      this.deliveryRepository
        .createQueryBuilder('delivery')
        .where('delivery.driverId = :id', { id })
        .andWhere('delivery.status = :status', { status: DeliveryStatus.COMPLETED })
        .select('SUM(delivery.driverEarnings)', 'total')
        .getRawOne()
        .then(result => result.total || 0),
    ]);

    return {
      totalDeliveries,
      completedDeliveries,
      cancelledDeliveries,
      completionRate: totalDeliveries > 0 ? (completedDeliveries / totalDeliveries) * 100 : 0,
      totalEarnings,
    };
  }

  /**
   * Update driver's average rating and total ratings
   */
  async updateDriverRating(driverId: string, averageRating: number, totalRatings: number): Promise<Driver> {
    const driver = await this.findById(driverId);
    driver.averageRating = averageRating;
    driver.totalRatings = totalRatings;
    return await this.driverRepository.save(driver);
  }

  async updateLocation(id: string, latitude: number, longitude: number): Promise<Driver> {
    const driver = await this.findById(id);
    if(!driver){
      throw new NotFoundException('Driver not found');
    }
    driver.latitude = latitude;
    driver.longitude = longitude;
    return await this.driverRepository.save(driver);
  }

  async getVehicles(id: string): Promise<Vehicle[]> {
    const driver = await this.findById(id);
    return await this.vehicleRepository.find({
      where: { driverId: id },
      relations: ['documents'],
    });
  }

  async delete(id: string): Promise<void> {
    const driver = await this.findById(id);
    await this.driverRepository.remove(driver);
  }

  async approveDriverWithVehicle(id: string): Promise<Driver> {
    const driver = await this.findById(id);
    const vehicle = await this.vehicleRepository.findOne({ where: { driverId: id } });

    if (!vehicle) {
      throw new BadRequestException('Driver has no registered vehicle');
    }

    await this.vehicleRepository.update(vehicle.id, { status: VehicleStatus.APPROVED });
    driver.approvalStatus = DriverStatus.APPROVED;
    driver.isPhoneVerified = true; // Set phone verification to true when approved
    
    return await this.driverRepository.save(driver);
  }

  async rejectDriver(id: string): Promise<Driver> {
    const driver = await this.findById(id);
    driver.approvalStatus = DriverStatus.REJECTED;
    driver.isPhoneVerified = false; // Keep phone verification false when rejected
    
    return await this.driverRepository.save(driver);
  }

  async findAvailableDrivers(): Promise<Driver[]> {
    return await this.driverRepository.find({
      where: {
        isOnline: true,
        isAvailable: true,
        approvalStatus: DriverStatus.APPROVED,
        isActive: true,
      },
      order: { lastOnlineAt: 'DESC' },
    });
  }
} 