import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common"
import { InjectRepository } from "@nestjs/typeorm"
import { Repository } from "typeorm"

import { Vehicle } from "./entities/vehicle.entity"
import { User } from "../user/entities/user.entity"
import type { CreateVehicleDto } from "./dto/create-vehicle.dto"
import type { UpdateVehicleDto } from "./dto/update-vehicle.dto"
import { VehicleStatus } from "../../common/enums/vehicle-status.enum"
import { UserRole } from "../../common/enums/user-role.enum"
import { AssignVehicleDto } from './dto/assign-vehicle.dto'
import { VehicleDocument } from './entities/vehicle-document.entity'
import { UploadVehicleDocumentDto } from './dto/upload-vehicle-document.dto'

@Injectable()
export class VehicleService {
  constructor(
    @InjectRepository(Vehicle)
    private readonly vehicleRepository: Repository<Vehicle>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(VehicleDocument)
    private readonly vehicleDocumentRepository: Repository<VehicleDocument>,
  ) {}

  async getAdminDashboardData(page = 1, limit = 10) {
    const query = this.vehicleRepository
      .createQueryBuilder("vehicle")
      .leftJoinAndSelect("vehicle.driver", "driver")
      .leftJoinAndSelect("vehicle.documents", "documents")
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
      make: vehicle.make,
      model: vehicle.model,
      licensePlate: vehicle.licensePlate,
      status: vehicle.status,
      driver: vehicle.driver ? {
        id: vehicle.driver.id,
        firstName: vehicle.driver.firstName,
        lastName: vehicle.driver.lastName,
        phoneNumber: vehicle.driver.phoneNumber,
      } : null,
      documents: vehicle.documents.map(doc => ({
        type: doc.documentType,
        path: doc.documentPath,
        expiryDate: doc.expiryDate
      })),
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

  async createVehicle(createVehicleDto: CreateVehicleDto, driverId?: string, isAdminRegistration: boolean = false): Promise<Vehicle> {
    if (driverId) {
      // Verify driver exists and has driver role
      const driver = await this.userRepository.findOne({
        where: { id: driverId, role: UserRole.DRIVER },
      });

      if (!driver) {
        throw new NotFoundException("Driver not found");
      }

      // Check if driver already has a vehicle
      const existingVehicle = await this.vehicleRepository.findOne({
        where: { driverId },
      });

      if (existingVehicle) {
        throw new BadRequestException("Driver already has a registered vehicle");
      }
    }

    const vehicle = this.vehicleRepository.create({
      make: createVehicleDto.brand,
      model: createVehicleDto.model,
      year: createVehicleDto.year,
      licensePlate: createVehicleDto.licensePlate,
      color: createVehicleDto.color,
      vehicleType: createVehicleDto.vehicleType,
      driverId,
      status: isAdminRegistration ? VehicleStatus.APPROVED : VehicleStatus.PENDING,
    });

    return await this.vehicleRepository.save(vehicle);
  }

  async getDriverVehicle(driverId: string): Promise<Vehicle> {
    const vehicle = await this.vehicleRepository.findOne({
      where: { driverId },
      relations: ['documents', 'driver'],
    });

    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    return vehicle;
  }

  async findOne(id: string): Promise<Vehicle> {
    const vehicle = await this.vehicleRepository.findOne({
      where: { id },
      relations: ['documents', 'driver'],
    });
    
    if (!vehicle) {
      throw new NotFoundException("Vehicle not found");
    }
    
    return vehicle;
  }

  async findByDriver(driverId: string): Promise<Vehicle[]> {
    return await this.vehicleRepository.find({
      where: { driverId },
      relations: ['documents'],
    });
  }

  async updateVehicle(id: string, updateVehicleDto: UpdateVehicleDto, driverId?: string): Promise<Vehicle> {
    const vehicle = await this.findOne(id);

    if (driverId && vehicle.driverId !== driverId) {
      throw new BadRequestException("You can only update your own vehicle");
    }

    // Reset status to pending if vehicle details are updated
    if (vehicle.status === VehicleStatus.APPROVED || vehicle.status === VehicleStatus.REJECTED) {
      vehicle.status = VehicleStatus.PENDING;
    }

    Object.assign(vehicle, {
      make: updateVehicleDto.brand,
      model: updateVehicleDto.model,
      year: updateVehicleDto.year,
      licensePlate: updateVehicleDto.licensePlate,
      color: updateVehicleDto.color,
      vehicleType: updateVehicleDto.vehicleType,
    });

    return await this.vehicleRepository.save(vehicle);
  }

  async getAllVehicles(page = 1, limit = 10, status?: VehicleStatus) {
    const query = this.vehicleRepository
      .createQueryBuilder("vehicle")
      .leftJoinAndSelect("vehicle.driver", "driver")
      .leftJoinAndSelect("vehicle.documents", "documents")
      .orderBy("vehicle.createdAt", "DESC");

    if (status) {
      query.where("vehicle.status = :status", { status });
    }

    query.skip((page - 1) * limit).take(limit);

    const [vehicles, total] = await query.getManyAndCount();

    return {
      vehicles,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async addDocument(vehicleId: string, documentData: UploadVehicleDocumentDto): Promise<VehicleDocument> {
    const vehicle = await this.findOne(vehicleId);
    const document = this.vehicleDocumentRepository.create({
      ...documentData,
      vehicleId: vehicle.id,
    });
    return await this.vehicleDocumentRepository.save(document);
  }

  async assignToDriver(vehicleId: string, assignVehicleDto: AssignVehicleDto): Promise<Vehicle> {
    const vehicle = await this.findOne(vehicleId);
    if (vehicle.driverId) {
      throw new BadRequestException('Vehicle is already assigned to a driver');
    }

    // Verify driver exists
    const driver = await this.userRepository.findOne({
      where: { id: assignVehicleDto.driverId, role: UserRole.DRIVER },
    });

    if (!driver) {
      throw new NotFoundException("Driver not found");
    }

    Object.assign(vehicle, {
      driverId: assignVehicleDto.driverId,
      assignmentStartDate: new Date(assignVehicleDto.startDate),
      assignmentEndDate: new Date(assignVehicleDto.endDate),
      isPrimaryVehicle: assignVehicleDto.isPrimaryVehicle,
    });

    return await this.vehicleRepository.save(vehicle);
  }

  async approveVehicle(id: string): Promise<Vehicle> {
    const vehicle = await this.findOne(id);
    vehicle.status = VehicleStatus.APPROVED;
    vehicle.rejectionReason = null;
    return await this.vehicleRepository.save(vehicle);
  }

  async rejectVehicle(id: string, reason: string): Promise<Vehicle> {
    const vehicle = await this.findOne(id);
    vehicle.status = VehicleStatus.REJECTED;
    vehicle.rejectionReason = reason;
    return await this.vehicleRepository.save(vehicle);
  }

  async suspendVehicle(id: string, reason: string): Promise<Vehicle> {
    const vehicle = await this.findOne(id);
    vehicle.status = VehicleStatus.SUSPENDED;
    vehicle.suspensionReason = reason;
    return await this.vehicleRepository.save(vehicle);
  }
}
