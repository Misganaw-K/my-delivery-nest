import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common"
import { InjectRepository } from "@nestjs/typeorm"
import { Repository } from "typeorm"

import { Vehicle } from "./entities/vehicle.entity"
import { User } from "../user/entities/user.entity"
import type { CreateVehicleDto } from "./dto/create-vehicle.dto"
import type { UpdateVehicleDto } from "./dto/update-vehicle.dto"
import { VehicleStatus } from "../../common/enums/vehicle-status.enum"
import { UserRole } from "../../common/enums/user-role.enum"

@Injectable()
export class VehicleService {
  constructor(
    @InjectRepository(Vehicle)
    private readonly vehicleRepository: Repository<Vehicle>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async getAdminDashboardData(page = 1, limit = 10) {
    const query = this.vehicleRepository
      .createQueryBuilder("vehicle")
      .leftJoinAndSelect("vehicle.driver", "driver")
      .orderBy("vehicle.createdAt", "DESC")
      .skip((page - 1) * limit)
      .take(limit);

    const [vehicles, total] = await query.getManyAndCount();

    // Get status counts
    const [
      totalPending,
      totalApproved,
      totalRejected,
      totalSuspended
    ] = await Promise.all([
      this.vehicleRepository.count({ where: { status: VehicleStatus.PENDING } }),
      this.vehicleRepository.count({ where: { status: VehicleStatus.APPROVED } }),
      this.vehicleRepository.count({ where: { status: VehicleStatus.REJECTED } }),
      this.vehicleRepository.count({ where: { status: VehicleStatus.SUSPENDED } })
    ]);

    const vehicleStats = vehicles.map(vehicle => ({
      id: vehicle.id,
      vehicleType: vehicle.vehicleType,
      brand: vehicle.brand,
      model: vehicle.model,
      licensePlate: vehicle.licensePlate,
      status: vehicle.status,
      driver: {
        id: vehicle.driver.id,
        fullName: vehicle.driver.fullName,
        phoneNumber: vehicle.driver.phoneNumber,
      },
      documents: {
        hasRegistration: !!vehicle.registrationDocument,
        hasInsurance: !!vehicle.insuranceDocument,
        hasVehicleImage: !!vehicle.vehicleImage,
      },
      createdAt: vehicle.createdAt,
    }));

    return {
      data: vehicleStats,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      stats: {
        totalPending,
        totalApproved,
        totalRejected,
        totalSuspended,
        total: totalPending + totalApproved + totalRejected + totalSuspended,
      }
    };
  }

  async createVehicle(createVehicleDto: CreateVehicleDto, driverId: string, isAdminRegistration: boolean = false): Promise<Vehicle> {
    // Verify driver exists and has driver role
    const driver = await this.userRepository.findOne({
      where: { id: driverId, role: UserRole.DRIVER },
    })

    if (!driver) {
      throw new NotFoundException("Driver not found")
    }

    // Check if driver already has a vehicle
    const existingVehicle = await this.vehicleRepository.findOne({
      where: { driverId },
    })

    if (existingVehicle) {
      throw new BadRequestException("Driver already has a registered vehicle")
    }

    const vehicle = this.vehicleRepository.create({
      ...createVehicleDto,
      driverId,
      // If admin is registering, automatically approve the vehicle
      status: isAdminRegistration ? VehicleStatus.APPROVED : VehicleStatus.PENDING,
    })

    return this.vehicleRepository.save(vehicle)
  }

  async getDriverVehicle(driverId: string): Promise<Vehicle> {
    const vehicle = await this.vehicleRepository.findOne({
      where: { driverId },
      relations: ["driver"],
    })

    if (!vehicle) {
      throw new NotFoundException("Vehicle not found")
    }

    return vehicle
  }

  async updateVehicle(vehicleId: string, updateVehicleDto: UpdateVehicleDto, driverId: string): Promise<Vehicle> {
    const vehicle = await this.vehicleRepository.findOne({
      where: { id: vehicleId, driverId },
    })

    if (!vehicle) {
      throw new NotFoundException("Vehicle not found")
    }

    // Reset status to pending if vehicle details are updated
    if (vehicle.status === VehicleStatus.APPROVED || vehicle.status === VehicleStatus.REJECTED) {
      vehicle.status = VehicleStatus.PENDING
    }

    Object.assign(vehicle, updateVehicleDto)
    return this.vehicleRepository.save(vehicle)
  }

  async getAllVehicles(page = 1, limit = 10, status?: VehicleStatus) {
    const query = this.vehicleRepository
      .createQueryBuilder("vehicle")
      .leftJoinAndSelect("vehicle.driver", "driver")
      .orderBy("vehicle.createdAt", "DESC")

    if (status) {
      query.where("vehicle.status = :status", { status })
    }

    query.skip((page - 1) * limit).take(limit)

    const [vehicles, total] = await query.getManyAndCount()

    return {
      vehicles,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    }
  }

  async approveVehicle(vehicleId: string): Promise<Vehicle> {
    const vehicle = await this.vehicleRepository.findOne({
      where: { id: vehicleId },
    })

    if (!vehicle) {
      throw new NotFoundException("Vehicle not found")
    }

    vehicle.status = VehicleStatus.APPROVED
    vehicle.rejectionReason = null

    return this.vehicleRepository.save(vehicle)
  }

  async rejectVehicle(vehicleId: string, reason: string): Promise<Vehicle> {
    const vehicle = await this.vehicleRepository.findOne({
      where: { id: vehicleId },
    })

    if (!vehicle) {
      throw new NotFoundException("Vehicle not found")
    }

    vehicle.status = VehicleStatus.REJECTED
    vehicle.rejectionReason = reason

    return this.vehicleRepository.save(vehicle)
  }

  async suspendVehicle(vehicleId: string, reason: string): Promise<Vehicle> {
    const vehicle = await this.vehicleRepository.findOne({
      where: { id: vehicleId },
    })

    if (!vehicle) {
      throw new NotFoundException("Vehicle not found")
    }

    vehicle.status = VehicleStatus.SUSPENDED
    vehicle.rejectionReason = reason

    return this.vehicleRepository.save(vehicle)
  }
}
