import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';
import { Driver } from './entities/driver.entity';
import { Delivery } from '../delivery/entities/delivery.entity';
import { User } from '../user/entities/user.entity';
import { Vehicle } from '../vehicle/entities/vehicle.entity';
import { CreateDriverDto } from './dto/create-driver.dto';
import { UpdateDriverDto } from './dto/update-driver.dto';
import { DriverFilterDto } from './dto/driver-filter.dto';
import { UserRole } from '../../common/enums/user-role.enum';
import { DriverStatus } from '../../common/enums/driver-status.enum';
import { VehicleAssignmentStatus } from '../../common/enums/vehicle-assignment-status.enum';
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

  async findAllWithFilters(filterDto: DriverFilterDto) {
    const {
      status,
      vehicleAssignmentStatus,
      location,
      rating,
      isOnline,
      isAvailable,
      isActive,
      search,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC'
    } = filterDto;

    const query = this.driverRepository
      .createQueryBuilder('driver')
      .leftJoinAndSelect('driver.vehicles', 'vehicles')
      .leftJoinAndSelect('driver.user', 'user');

    // Filter by driver status
    if (status) {
      query.andWhere('driver.approvalStatus = :status', { status });
    }

    // Filter by vehicle assignment status
    if (vehicleAssignmentStatus) {
      query.andWhere('driver.vehicleAssignmentStatus = :vehicleAssignmentStatus', { vehicleAssignmentStatus });
    }

    // Filter by location (address)
    if (location) {
      query.andWhere('driver.address ILIKE :location', { location: `%${location}%` });
    }

    // Filter by specific rating
    if (rating !== undefined) {
      query.andWhere('driver.averageRating = :rating', { rating });
    }

    // Filter by online status
    if (isOnline !== undefined) {
      query.andWhere('driver.isOnline = :isOnline', { isOnline });
    }

    // Filter by availability status
    if (isAvailable !== undefined) {
      query.andWhere('driver.isAvailable = :isAvailable', { isAvailable });
    }

    // Filter by active status
    if (isActive !== undefined) {
      query.andWhere('driver.isActive = :isActive', { isActive });
    }

    // Search by name or phone number
    if (search) {
      query.andWhere(
        '(driver.fullName ILIKE :search OR driver.phoneNumber ILIKE :search)',
        { search: `%${search}%` }
      );
    }

    // Apply sorting
    query.orderBy(`driver.${sortBy}`, sortOrder);

    // Apply pagination
    query.skip((page - 1) * limit).take(limit);

    const [drivers, total] = await query.getManyAndCount();

    return {
      drivers,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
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
    // Check if email or phone number already exists
    const existingUser = await this.userRepository.findOne({
      where: { email: createDriverDto.email },
    });
    const existingDriverByPhone = await this.driverRepository.findOne({
      where: { phoneNumber: createDriverDto.phoneNumber },
    });
    if (existingUser || existingDriverByPhone) {
      throw new BadRequestException('User already exists');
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
      ...(typeof (updateDriverDto as any).isOnline !== 'undefined' && { isOnline: (updateDriverDto as any).isOnline }),
    });

    return await this.driverRepository.save(driver);
  }

  async updateLocation(driverId: string, latitude: number, longitude: number): Promise<Driver> {
    const driver = await this.findById(driverId);
    console.log("driver",driver)
    driver.latitude = latitude;
    driver.longitude = longitude;
    driver.lastLocationUpdate = new Date();
    return this.driverRepository.save(driver);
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

  /**
   * Update driver's average rating and total ratings
   */
  async updateDriverRating(driverId: string, averageRating: number, totalRatings: number): Promise<Driver> {
    const driver = await this.findById(driverId);
    driver.averageRating = Number(averageRating.toFixed(2));
    driver.totalRatings = totalRatings;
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
    driver.vehicleAssignmentStatus = VehicleAssignmentStatus.ASSIGNED;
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

  async getAvailableDrivers(requestingUser?: any): Promise<any[]> {
    // Find drivers who are online, available, approved, active
    const drivers = await this.driverRepository.find({
      where: {
        isOnline: true,
        isAvailable: true,
        approvalStatus: DriverStatus.APPROVED,
        isActive: true,
      },
      relations: ['vehicles', 'user'],
      order: { lastOnlineAt: 'DESC' },
    });

    // Filter out drivers who have any non-completed deliveries
    const availableDrivers: Driver[] = [];
    for (const driver of drivers) {
      const activeDelivery = await this.deliveryRepository.findOne({
        where: {
          driverId: driver.id,
          isCompleted: false,
        },
      });
      if (!activeDelivery) {
        availableDrivers.push(driver);
      }
    }

    // If the requesting user is a customer, return only public info
    if (requestingUser && requestingUser.role === UserRole.CUSTOMER) {
      return availableDrivers.map(driver => ({
        id: driver.id,
        fullName: driver.fullName,
        phoneNumber: driver.phoneNumber,
        averageRating: Number(driver.averageRating.toFixed(2)),
        totalRatings: driver.totalRatings,
        isOnline: driver.isOnline,
        isAvailable: driver.isAvailable,
        lastOnlineAt: driver.lastOnlineAt,
      }));
    }
    // Otherwise (admin), return full driver objects
    return availableDrivers;
  }

  async getDriverBalance(driverId: string): Promise<number> {
    const driver = await this.findById(driverId);
    return Number(driver.balance);
  }

  async topUpDriverBalance(driverId: string, amount: number): Promise<Driver> {
    const driver = await this.findById(driverId);
  
    const currentBalance = parseFloat(driver.balance as any) || 0;
    driver.balance = (currentBalance + amount).toFixed(2) as any;
  
    const updatedDriver = await this.driverRepository.save(driver);
    updatedDriver.balance = parseFloat(updatedDriver.balance as any);
  
    return updatedDriver;
  }
  

  /**
   * Get current location of all active drivers
   * This method is accessible by customers and any logged-in user
   */
  async getDriversCurrentLocation(): Promise<any[]> {
    const drivers = await this.driverRepository.find({
      where: {
        isActive: true,
        isOnline: true,
        approvalStatus: DriverStatus.APPROVED,
      },
      select: [
        'id',
        'fullName',
        'phoneNumber',
        'latitude',
        'longitude',
        'lastLocationUpdate',
        'isOnline',
        'isAvailable',
        'averageRating',
        'vehicleAssignmentStatus',
      ],
      relations: ['vehicles'],
    });

    return drivers.map(driver => ({
      id: driver.id,
      fullName: driver.fullName,
      phoneNumber: driver.phoneNumber,
      latitude: driver.latitude,
      longitude: driver.longitude,
      lastLocationUpdate: driver.lastLocationUpdate,
      isOnline: driver.isOnline,
      isAvailable: driver.isAvailable,
      averageRating: Number(driver.averageRating),
      vehicleAssignmentStatus: driver.vehicleAssignmentStatus,
      vehicles: driver.vehicles?.map(vehicle => ({
        id: vehicle.id,
        vehicleType: vehicle.vehicleType,
        licensePlate: vehicle.licensePlate,
        status: vehicle.status,
      })) || [],
    }));
  }

  /**
   * Get current location of a specific driver
   * This method is accessible by customers and any logged-in user
   */
  async getDriverCurrentLocation(driverId: string): Promise<any> {
    const driver = await this.driverRepository.findOne({
      where: {
        id: driverId,
        isActive: true,
        approvalStatus: DriverStatus.APPROVED,
      },
      select: [
        'id',
        'fullName',
        'phoneNumber',
        'latitude',
        'longitude',
        'lastLocationUpdate',
        'isOnline',
        'isAvailable',
        'averageRating',
        'vehicleAssignmentStatus',
      ],
      relations: ['vehicles'],
    });

    if (!driver) {
      throw new NotFoundException('Driver not found or not active');
    }

    return {
      id: driver.id,
      fullName: driver.fullName,
      phoneNumber: driver.phoneNumber,
      latitude: driver.latitude,
      longitude: driver.longitude,
      lastLocationUpdate: driver.lastLocationUpdate,
      isOnline: driver.isOnline,
      isAvailable: driver.isAvailable,
      averageRating: Number(driver.averageRating),
      vehicleAssignmentStatus: driver.vehicleAssignmentStatus,
      vehicles: driver.vehicles?.map(vehicle => ({
        id: vehicle.id,
        vehicleType: vehicle.vehicleType,
        licensePlate: vehicle.licensePlate,
        status: vehicle.status,
      })) || [],
    };
  }
} 