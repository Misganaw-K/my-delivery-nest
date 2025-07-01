import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, Request, Inject, BadRequestException, UseInterceptors, UploadedFiles } from "@nestjs/common"
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from "@nestjs/swagger"
import { FileFieldsInterceptor } from '@nestjs/platform-express'
import { AuthGuard } from '@nestjs/passport'
import { diskStorage } from 'multer'
import { extname } from 'path'

import { VehicleService } from "./vehicle.service"
import { CreateVehicleDto } from "./dto/create-vehicle.dto"
import { AdminCreateVehicleDto } from "./dto/admin-create-vehicle.dto"
import { UpdateVehicleDto } from "./dto/update-vehicle.dto"
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard"
import { RolesGuard } from "../../common/guards/roles.guard"
import { Roles } from "../../common/decorators/roles.decorator"
import { UserRole } from "../../common/enums/user-role.enum"
import { VehicleStatus } from "../../common/enums/vehicle-status.enum"
import { AssignVehicleDto } from './dto/assign-vehicle.dto'
import { UploadVehicleDocumentDto } from './dto/upload-vehicle-document.dto'
import { DriverService } from "../driver/driver.service"

@ApiTags("Vehicles")
@Controller("vehicles")
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class VehicleController {
  constructor(
    @Inject(VehicleService)
    private readonly vehicleService: VehicleService,
    @Inject(DriverService)
    private readonly driverService: DriverService
  ) {}

  @Post('register')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Register a new vehicle (Admin only)" })
  @ApiResponse({ status: 201, description: "Vehicle registered successfully" })
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'registrationDocument', maxCount: 1 },
        { name: 'insuranceDocument', maxCount: 1 },
        { name: 'vehiclePhotos', maxCount: 4 },
      ],
      {
        storage: diskStorage({
          destination: './uploads/vehicles',
          filename: (req, file, cb) => {
            const randomName = Array(32)
              .fill(null)
              .map(() => Math.round(Math.random() * 16).toString(16))
              .join('');
            return cb(null, `${randomName}${extname(file.originalname)}`);
          },
        }),
        fileFilter: (req, file, cb) => {
          if (file.fieldname === 'vehiclePhotos') {
            if (!file.originalname.match(/\.(jpg|jpeg|png)$/)) {
              return cb(new Error('Only image files are allowed for photos!'), false);
            }
          } else {
            if (!file.originalname.match(/\.(pdf|jpg|jpeg|png)$/)) {
              return cb(new Error('Only PDF and image files are allowed for documents!'), false);
            }
          }
          cb(null, true);
        },
        limits: {
          fileSize: 5 * 1024 * 1024, // 5MB limit per file
        },
      },
    ),
  )
  async createVehicle(
    @Body() createVehicleDto: CreateVehicleDto,
    @UploadedFiles()
    files: {
      registrationDocument?: Express.Multer.File[];
      insuranceDocument?: Express.Multer.File[];
      vehiclePhotos?: Express.Multer.File[];
    },
  ) {
    const documents = {
      registrationDocument: files.registrationDocument?.[0]?.path,
      insuranceDocument: files.insuranceDocument?.[0]?.path,
      vehiclePhotos: files.vehiclePhotos?.map(photo => photo.path),
    };
    
    const dtoWithoutDocumentUrls = { ...createVehicleDto };
    delete dtoWithoutDocumentUrls.registrationDocument;
    delete dtoWithoutDocumentUrls.insuranceDocument;
    delete dtoWithoutDocumentUrls.vehicleImage; 

    return this.vehicleService.createVehicle({ ...dtoWithoutDocumentUrls, documents }, null, true);
  }

  @Get('my-vehicle')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Get driver vehicle' })
  @ApiResponse({ status: 200, description: 'Vehicle retrieved successfully' })
  async getMyVehicle(@Request() req) {
    return this.vehicleService.getDriverVehicle(req.user.id);
  }

  @Put(":id")
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: "Update vehicle details" })
  @ApiResponse({ status: 200, description: "Vehicle updated successfully" })
  async updateVehicle(@Param('id') id: string, @Body() updateVehicleDto: UpdateVehicleDto, @Request() req) {
    return this.vehicleService.updateVehicle(id, updateVehicleDto, req.user.id)
  }

  @Get('driver/:id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get driver by ID (Admin only)' })
  @ApiResponse({ status: 200, description: 'Driver retrieved successfully' })
  async getDriverById(@Param('id') id: string) {
    return this.driverService.findById(id);
  }

  @Get("all")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Get all vehicles (Admin only)" })
  @ApiResponse({ status: 200, description: "Vehicles retrieved successfully" })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: VehicleStatus })
  async getAllVehicles(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: VehicleStatus,
  ) {
    const pageNum = page && !isNaN(Number(page)) && page !== '' ? Number(page) : 1;
    const limitNum = limit && !isNaN(Number(limit)) && limit !== '' ? Number(limit) : 10;
    return this.vehicleService.getAllVehicles(pageNum, limitNum, status)
  }

  @Put(':vehicleId/assign/:driverId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Assign vehicle to a driver (Admin only)' })
  @ApiResponse({ status: 200, description: 'Vehicle assigned to driver successfully' })
  async assignVehicle(
    @Param('vehicleId') vehicleId: string,
    @Param('driverId') driverId: string,
  ) {
    return this.vehicleService.assignToDriver(vehicleId, { driverId });
  }

  @Get(':id')
  async getVehicle(@Param('id') id: string) {
    return this.vehicleService.findOne(id);
  }

}
