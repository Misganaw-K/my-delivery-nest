import { Controller, Get, Post, Put, Patch, Delete, Body, Param, UseGuards, Query, Request, ForbiddenException, BadRequestException, UseInterceptors, UploadedFile } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { DriverService } from './driver.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { UpdateDriverDto } from './dto/update-driver.dto';
import { CreateDriverDto } from './dto/create-driver.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { AuthGuard } from '@nestjs/passport';
import { DriverAvailabilityService } from './driver-availability.service';
import { UpdateOnlineStatusDto, UpdateAvailabilityStatusDto, UpdateLocationAndAvailabilityDto, FindNearbyDriversDto } from './dto/update-driver-status.dto';

@ApiTags('Driver Management')
@Controller('drivers')
@UseGuards(JwtAuthGuard, RolesGuard, AuthGuard('jwt'))
@ApiBearerAuth()
export class DriverController {
  constructor(
    private readonly driverService: DriverService,
    private readonly driverAvailabilityService: DriverAvailabilityService,
  ) {}

  @Post('register')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Register a new driver with vehicle (Admin only)' })
  @ApiResponse({ status: 201, description: 'Driver and vehicle registered successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - validation error or duplicate entry' })
  @UseInterceptors(
    FileInterceptor('driverPhoto', {
      storage: diskStorage({
        destination: './uploads/drivers',
        filename: (req, file, cb) => {
          const randomName = Array(32)
            .fill(null)
            .map(() => Math.round(Math.random() * 16).toString(16))
            .join('');
          return cb(null, `${randomName}${extname(file.originalname)}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (!file.originalname.match(/\.(jpg|jpeg|png)$/)) {
          return cb(new Error('Only image files are allowed!'), false);
        }
        cb(null, true);
      },
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
      },
    }),
  )
  async registerDriver(
    @Body() createDriverDto: CreateDriverDto,
    @UploadedFile() driverPhoto: Express.Multer.File,
  ) {
    const photoPath = driverPhoto ? driverPhoto.path : null;
    try {
      return await this.driverService.createDriver({ ...createDriverDto, driverPhoto: photoPath });
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(error.message || 'Failed to register driver');
    }
  }

  @Get('admin-dashboard')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Get admin's driver dashboard data" })
  @ApiResponse({ status: 200, description: "Admin dashboard data retrieved successfully" })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getAdminDashboard(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10'
  ) {
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    return this.driverService.getAdminDashboardData(pageNum, limitNum);
  }

  @Get('profile')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: "Get driver's own profile" })
  @ApiResponse({ status: 200, description: "Profile retrieved successfully" })
  async getProfile(@Request() req) {
    return this.driverService.findById(req.user.id);
  }

  @Put('profile')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: "Update driver's own profile" })
  @ApiResponse({ status: 200, description: "Profile updated successfully" })
  @UseInterceptors(
    FileInterceptor('driverPhoto', {
      storage: diskStorage({
        destination: './uploads/drivers',
        filename: (req, file, cb) => {
          const randomName = Array(32)
            .fill(null)
            .map(() => Math.round(Math.random() * 16).toString(16))
            .join('');
          return cb(null, `${randomName}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async updateProfile(
    @Request() req,
    @Body() updateDriverDto: UpdateDriverDto,
    @UploadedFile() driverPhoto: Express.Multer.File,
  ) {
    const photoPath = driverPhoto ? driverPhoto.path : null;
    return this.driverService.update(req.user.id, { ...updateDriverDto, driverPhoto:photoPath });
  }

  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get all drivers (Admin only)' })
  @ApiResponse({ status: 200, description: 'Return all drivers.' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async findAll(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10'
  ) {
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    return this.driverService.findAll(pageNum, limitNum);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.DRIVER)
  @ApiOperation({ summary: 'Get driver by id (Admin & Driver)' })
  @ApiResponse({ status: 200, description: 'Return driver by id.' })
  async findOne(@Param('id') id: string, @Request() req) {
    // Drivers can only view their own profile
    if (req.user.role === UserRole.DRIVER && req.user.id !== id) {
      throw new ForbiddenException("You can only view your own profile");
    }
    return this.driverService.findById(id);
  }

  @Put(':id')
  @Roles(UserRole.ADMIN, UserRole.DRIVER)
  @ApiOperation({ summary: 'Update driver (Admin & Driver)' })
  @ApiResponse({ status: 200, description: 'Driver has been updated.' })
  @UseInterceptors(
    FileInterceptor('driverPhoto', {
      storage: diskStorage({
        destination: './uploads/drivers',
        filename: (req, file, cb) => {
          const randomName = Array(32)
            .fill(null)
            .map(() => Math.round(Math.random() * 16).toString(16))
            .join('');
          return cb(null, `${randomName}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async update(
    @Param('id') id: string, 
    @Body() updateDriverDto: UpdateDriverDto,
    @Request() req,
    @UploadedFile() driverPhoto: Express.Multer.File,
  ) {
    // Drivers can only update their own profile
    if (req.user.role === UserRole.DRIVER && req.user.id !== id) {
      throw new ForbiddenException("You can only update your own profile");
    }
    const photoPath = driverPhoto ? driverPhoto.path : null;
    return this.driverService.update(id, { ...updateDriverDto, driverPhoto:photoPath });
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete driver (Admin only)' })
  @ApiResponse({ status: 200, description: 'Driver has been deleted.' })
  async remove(@Param('id') id: string) {
    return this.driverService.delete(id);
  }

  @Get(':id/vehicles')
  @Roles(UserRole.ADMIN, UserRole.DRIVER)
  @ApiOperation({ summary: 'Get driver vehicles (Admin & Driver)' })
  @ApiResponse({ status: 200, description: 'Return driver vehicles.' })
  async getVehicles(@Param('id') id: string, @Request() req) {
    // Drivers can only view their own vehicles
    if (req.user.role === UserRole.DRIVER && req.user.id !== id) {
      throw new ForbiddenException("You can only view your own vehicles");
    }
    return this.driverService.getVehicles(id);
  }

  @Get(':id/delivery-history')
  @Roles(UserRole.ADMIN, UserRole.DRIVER)
  @ApiOperation({ summary: 'Get driver delivery history' })
  @ApiResponse({ status: 200, description: 'Return driver delivery history.' })
  async getDeliveryHistory(@Param('id') id: string, @Request() req) {
    // Drivers can only view their own delivery history
    if (req.user.role === UserRole.DRIVER && req.user.id !== id) {
      throw new ForbiddenException("You can only view your own delivery history");
    }
    return this.driverService.getDeliveryHistory(id);
  }

  @Put(':id/location')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Update driver location' })
  @ApiResponse({ status: 200, description: 'Driver location updated successfully' })
  async updateLocation(
    @Param('id') id: string,
    @Body() locationData: { latitude: number; longitude: number },
    @Request() req
  ) {
    // Drivers can only update their own location
    if (req.user.id !== id) {
      throw new ForbiddenException("You can only update your own location");
    }
    return this.driverService.updateLocation(id, locationData.latitude, locationData.longitude);
  }

  @Get(':id/history')
  @Roles(UserRole.ADMIN, UserRole.DRIVER)
  @ApiOperation({ summary: 'Get driver delivery history (Admin and Driver)' })
  @ApiResponse({ status: 200, description: 'Driver history retrieved successfully' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getHistory(
    @Param('id') id: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Request() req
  ) {
    // Drivers can only view their own history
    if (req.user.role === UserRole.DRIVER && req.user.id !== id) {
      throw new ForbiddenException('You can only view your own history');
    }
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    return this.driverService.getDeliveryHistory(id, pageNum, limitNum);
  }

  @Get(':id/stats')
  @Roles(UserRole.ADMIN, UserRole.DRIVER)
  @ApiOperation({ summary: 'Get driver statistics (Admin and Driver)' })
  @ApiResponse({ status: 200, description: 'Driver statistics retrieved successfully' })
  async getStats(@Param('id') id: string, @Request() req) {
    // Drivers can only view their own stats
    if (req.user.role === UserRole.DRIVER && req.user.id !== id) {
      throw new ForbiddenException('You can only view your own statistics');
    }
    return this.driverService.getDriverStats(id);
  }

  @Put(':id/approve-with-vehicle')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Approve driver and their vehicle (Admin only)' })
  @ApiResponse({ status: 200, description: 'Driver and vehicle have been approved.' })
  async approveDriverWithVehicle(
    @Param('id') id: string,
  ) {
    return this.driverService.approveDriverWithVehicle(id);
  }

  @Put(':id/reject')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Reject driver (Admin only)' })
  @ApiResponse({ status: 200, description: 'Driver has been rejected.' })
  async rejectDriver(@Param('id') id: string) {
    return this.driverService.rejectDriver(id);
  }

  // New availability endpoints
  @Patch(':id/online-status')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Update driver online status' })
  @ApiResponse({ status: 200, description: 'Online status updated successfully' })
  async updateOnlineStatus(
    @Param('id') id: string,
    @Body() updateOnlineStatusDto: UpdateOnlineStatusDto,
    @Request() req
  ) {
    // Drivers can only update their own online status
    if (req.user.id !== id) {
      throw new ForbiddenException("You can only update your own online status");
    }
    return this.driverAvailabilityService.updateOnlineStatus(id, updateOnlineStatusDto.isOnline);
  }

  @Patch(':id/availability-status')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Update driver availability status' })
  @ApiResponse({ status: 200, description: 'Availability status updated successfully' })
  async updateAvailabilityStatus(
    @Param('id') id: string,
    @Body() updateAvailabilityStatusDto: UpdateAvailabilityStatusDto,
    @Request() req
  ) {
    // Drivers can only update their own availability status
    if (req.user.id !== id) {
      throw new ForbiddenException("You can only update your own availability status");
    }
    return this.driverAvailabilityService.updateAvailabilityStatus(id, updateAvailabilityStatusDto.isAvailable);
  }

  @Put(':id/location-and-availability')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Update driver location and availability' })
  @ApiResponse({ status: 200, description: 'Location and availability updated successfully' })
  async updateLocationAndAvailability(
    @Param('id') id: string,
    @Body() updateLocationAndAvailabilityDto: UpdateLocationAndAvailabilityDto,
    @Request() req
  ) {
    // Drivers can only update their own location and availability
    if (req.user.id !== id) {
      throw new ForbiddenException("You can only update your own location and availability");
    }
    return this.driverAvailabilityService.updateLocationAndAvailability(
      id,
      updateLocationAndAvailabilityDto.latitude,
      updateLocationAndAvailabilityDto.longitude,
      updateLocationAndAvailabilityDto.isAvailable
    );
  }

  @Get(':id/status')
  @Roles(UserRole.DRIVER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get driver status summary' })
  @ApiResponse({ status: 200, description: 'Driver status retrieved successfully' })
  async getDriverStatus(@Param('id') id: string, @Request() req) {
    // Drivers can only view their own status, admins can view any driver's status
    if (req.user.role === UserRole.DRIVER && req.user.id !== id) {
      throw new ForbiddenException("You can only view your own status");
    }
    return this.driverAvailabilityService.getDriverStatus(id);
  }

  // Customer endpoints for finding nearby drivers
  @Get('nearby/available')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Find nearby available drivers (Customer)' })
  @ApiResponse({ status: 200, description: 'Nearby drivers retrieved successfully' })
  async findNearbyAvailableDrivers(@Query() findNearbyDriversDto: FindNearbyDriversDto) {
    return this.driverAvailabilityService.findNearbyAvailableDrivers(
      findNearbyDriversDto.latitude,
      findNearbyDriversDto.longitude,
      findNearbyDriversDto.radius,
      findNearbyDriversDto.limit
    );
  }

  // Admin endpoints for monitoring
  @Get('online/count')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get count of online drivers (Admin only)' })
  @ApiResponse({ status: 200, description: 'Online drivers count retrieved successfully' })
  async getOnlineDriversCount() {
    const count = await this.driverAvailabilityService.getOnlineDriversCount();
    return { onlineDriversCount: count };
  }

  @Get('area/:latitude/:longitude')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get drivers in specific area (Admin only)' })
  @ApiResponse({ status: 200, description: 'Drivers in area retrieved successfully' })
  async getDriversInArea(
    @Param('latitude') latitude: number,
    @Param('longitude') longitude: number,
    @Query('radius') radius: number = 5
  ) {
    return this.driverAvailabilityService.getDriversInArea(latitude, longitude, radius);
  }
} 