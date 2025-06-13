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

@ApiTags("Vehicles")
@Controller("vehicles")
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class VehicleController {
  constructor(
    @Inject(VehicleService)
    private readonly vehicleService: VehicleService
  ) {}

  @Get("admin-dashboard")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Get admin's vehicle dashboard data" })
  @ApiResponse({ status: 200, description: "Admin dashboard data retrieved successfully" })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getAdminDashboard(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10'
  ) {
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    return this.vehicleService.getAdminDashboardData(pageNum, limitNum);
  }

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

  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Get all vehicles (Admin only)" })
  @ApiResponse({ status: 200, description: "Vehicles retrieved successfully" })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: VehicleStatus })
  async getAllVehicles(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('status') status?: VehicleStatus,
  ) {
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    return this.vehicleService.getAllVehicles(pageNum, limitNum, status)
  }

  @Put(':id/approve')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Approve vehicle (Admin only)' })
  @ApiResponse({ status: 200, description: 'Vehicle approved successfully' })
  async approveVehicle(@Param('id') id: string) {
    return this.vehicleService.approveVehicle(id);
  }

  @Put(":id/reject")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Reject vehicle (Admin only)" })
  @ApiResponse({ status: 200, description: "Vehicle rejected successfully" })
  async rejectVehicle(@Param('id') id: string, @Body() body: { reason: string }) {
    return this.vehicleService.rejectVehicle(id, body.reason)
  }

  @Put(":id/suspend")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Suspend vehicle (Admin only)" })
  @ApiResponse({ status: 200, description: "Vehicle suspended successfully" })
  async suspendVehicle(@Param('id') id: string, @Body() body: { reason: string }) {
    return this.vehicleService.suspendVehicle(id, body.reason)
  }

  @Post(':id/documents')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'document', maxCount: 1 },
      ],
      {
        storage: diskStorage({
          destination: './uploads/vehicle-documents',
          filename: (req, file, cb) => {
            const randomName = Array(32)
              .fill(null)
              .map(() => Math.round(Math.random() * 16).toString(16))
              .join('');
            return cb(null, `${randomName}${extname(file.originalname)}`);
          },
        }),
        fileFilter: (req, file, cb) => {
          if (!file.originalname.match(/\.(pdf|jpg|jpeg|png)$/)) {
            return cb(new Error('Only PDF and image files are allowed!'), false);
          }
          cb(null, true);
        },
        limits: {
          fileSize: 5 * 1024 * 1024, // 5MB limit
        },
      },
    ),
  )
  async uploadDocument(
    @Param('id') id: string,
    @Body() uploadDocumentDto: UploadVehicleDocumentDto,
    @UploadedFiles()
    files: {
      document?: Express.Multer.File[];
    },
  ) {
    const documentPath = files.document?.[0]?.path;
    return this.vehicleService.addDocument(id, { ...uploadDocumentDto, documentPath });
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

  @Get('driver/:driverId')
  async getDriverVehicles(@Param('driverId') driverId: string) {
    return this.vehicleService.findByDriver(driverId);
  }
}
