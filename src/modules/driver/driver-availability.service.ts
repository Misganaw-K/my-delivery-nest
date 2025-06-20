import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Driver } from './entities/driver.entity';
import { Delivery } from '../delivery/entities/delivery.entity';
import { DriverStatus } from '../../common/enums/driver-status.enum';
import { DeliveryStatus } from '../../common/enums/delivery-status.enum';

export interface NearbyDriver {
  id: string;
  fullName: string;
  phoneNumber: string;
  latitude: number;
  longitude: number;
  distance: number;
  averageRating: number;
  totalRatings: number;
  vehicleType?: string;
  vehicleModel?: string;
  vehicleColor?: string;
  estimatedArrivalTime: number; // in minutes
}

@Injectable()
export class DriverAvailabilityService {
  constructor(
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    @InjectRepository(Delivery)
    private readonly deliveryRepository: Repository<Delivery>,
  ) {}

  /**
   * Update driver's online status
   */
  async updateOnlineStatus(driverId: string, isOnline: boolean): Promise<Driver> {
    const driver = await this.driverRepository.findOne({
      where: { id: driverId },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    if (driver.approvalStatus !== DriverStatus.APPROVED) {
      throw new BadRequestException('Driver must be approved to go online');
    }

    if (!driver.isActive) {
      throw new BadRequestException('Driver account is not active');
    }

    driver.isOnline = isOnline;
    driver.isAvailable = isOnline; // When going online, also set as available
    driver.lastOnlineAt = new Date();

    return await this.driverRepository.save(driver);
  }

  /**
   * Update driver's availability status
   */
  async updateAvailabilityStatus(driverId: string, isAvailable: boolean): Promise<Driver> {
    const driver = await this.driverRepository.findOne({
      where: { id: driverId },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    if (!driver.isOnline) {
      throw new BadRequestException('Driver must be online to change availability');
    }

    driver.isAvailable = isAvailable;
    return await this.driverRepository.save(driver);
  }

  /**
   * Update driver's location and availability
   */
  async updateLocationAndAvailability(
    driverId: string, 
    latitude: number, 
    longitude: number,
    isAvailable?: boolean
  ): Promise<Driver> {
    const driver = await this.driverRepository.findOne({
      where: { id: driverId },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    driver.latitude = latitude;
    driver.longitude = longitude;
    driver.lastLocationUpdate = new Date();

    if (isAvailable !== undefined) {
      driver.isAvailable = isAvailable;
    }

    return await this.driverRepository.save(driver);
  }

  /**
   * Find nearby available drivers within specified radius (default 1km)
   */
  async findNearbyAvailableDrivers(
    customerLatitude: number,
    customerLongitude: number,
    radius: number = 1, // Default 1km radius
    limit: number = 10
  ): Promise<NearbyDriver[]> {
    // Get all available drivers
    const availableDrivers = await this.driverRepository
      .createQueryBuilder('driver')
      .leftJoinAndSelect('driver.vehicles', 'vehicle')
      .where('driver.isOnline = :isOnline', { isOnline: true })
      .andWhere('driver.isAvailable = :isAvailable', { isAvailable: true })
      .andWhere('driver.approvalStatus = :approvalStatus', { approvalStatus: DriverStatus.APPROVED })
      .andWhere('driver.isActive = :isActive', { isActive: true })
      .andWhere('driver.latitude IS NOT NULL')
      .andWhere('driver.longitude IS NOT NULL')
      .getMany();

    // Calculate distance for each driver and filter by radius
    const driversWithDistance = availableDrivers
      .map(driver => {
        const distance = this.calculateDistance(
          customerLatitude,
          customerLongitude,
          driver.latitude,
          driver.longitude
        );
        return { ...driver, distance };
      })
      .filter(driver => driver.distance <= radius)
      .sort((a, b) => a.distance - b.distance) // Sort by nearest first
      .slice(0, limit);

    // Transform to response format
    return driversWithDistance.map(driver => {
      const vehicle = driver.vehicles?.[0]; // Get first vehicle
      return {
        id: driver.id,
        fullName: driver.fullName,
        phoneNumber: driver.phoneNumber,
        latitude: driver.latitude,
        longitude: driver.longitude,
        distance: Number(driver.distance.toFixed(2)),
        averageRating: driver.averageRating,
        totalRatings: driver.totalRatings,
        vehicleType: vehicle?.vehicleType,
        vehicleModel: vehicle?.model,
        vehicleColor: vehicle?.color,
        estimatedArrivalTime: Math.round(driver.distance * 3), // Rough estimate: 3 minutes per km
      };
    });
  }

  /**
   * Check if driver is currently on a delivery
   */
  async isDriverOnDelivery(driverId: string): Promise<boolean> {
    const activeDelivery = await this.deliveryRepository.findOne({
      where: {
        driverId,
        status: DeliveryStatus.ACCEPTED,
        isCompleted: false,
      },
    });

    return !!activeDelivery;
  }

  /**
   * Get driver's current status summary
   */
  async getDriverStatus(driverId: string) {
    const driver = await this.driverRepository.findOne({
      where: { id: driverId },
      relations: ['vehicles'],
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    const isOnDelivery = await this.isDriverOnDelivery(driverId);

    return {
      id: driver.id,
      fullName: driver.fullName,
      isOnline: driver.isOnline,
      isAvailable: driver.isAvailable && !isOnDelivery,
      isOnDelivery,
      lastOnlineAt: driver.lastOnlineAt,
      lastLocationUpdate: driver.lastLocationUpdate,
      latitude: driver.latitude,
      longitude: driver.longitude,
      approvalStatus: driver.approvalStatus,
      isActive: driver.isActive,
      averageRating: driver.averageRating,
      totalRatings: driver.totalRatings,
      vehicle: driver.vehicles?.[0] || null,
    };
  }

  /**
   * Calculate distance between two points using Haversine formula
   */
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

  /**
   * Get all online drivers count
   */
  async getOnlineDriversCount(): Promise<number> {
    return await this.driverRepository.count({
      where: {
        isOnline: true,
        isAvailable: true,
        approvalStatus: DriverStatus.APPROVED,
        isActive: true,
      },
    });
  }

  /**
   * Get drivers in a specific area (for admin dashboard)
   */
  async getDriversInArea(
    centerLat: number,
    centerLng: number,
    radius: number = 5
  ): Promise<NearbyDriver[]> {
    const drivers = await this.driverRepository
      .createQueryBuilder('driver')
      .leftJoinAndSelect('driver.vehicles', 'vehicle')
      .where('driver.latitude IS NOT NULL')
      .andWhere('driver.longitude IS NOT NULL')
      .getMany();

    return drivers
      .map(driver => {
        const distance = this.calculateDistance(
          centerLat,
          centerLng,
          driver.latitude,
          driver.longitude
        );
        return { ...driver, distance };
      })
      .filter(driver => driver.distance <= radius)
      .sort((a, b) => a.distance - b.distance)
      .map(driver => {
        const vehicle = driver.vehicles?.[0];
        return {
          id: driver.id,
          fullName: driver.fullName,
          phoneNumber: driver.phoneNumber,
          latitude: driver.latitude,
          longitude: driver.longitude,
          distance: Number(driver.distance.toFixed(2)),
          averageRating: driver.averageRating,
          totalRatings: driver.totalRatings,
          isOnline: driver.isOnline,
          isAvailable: driver.isAvailable,
          vehicleType: vehicle?.vehicleType,
          vehicleModel: vehicle?.model,
          vehicleColor: vehicle?.color,
          estimatedArrivalTime: Math.round(driver.distance * 3),
        };
      });
  }
} 