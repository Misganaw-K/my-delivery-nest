import { Controller, Get, Post, Put, Patch, Delete, Body, Param, UseGuards, Query, Request, ForbiddenException, BadRequestException, UseInterceptors, UploadedFile } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { DriverService } from './driver.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { UpdateDriverDto } from './dto/update-driver.dto';
import { CreateDriverDto } from './dto/create-driver.dto';
import { DriverFilterDto } from './dto/driver-filter.dto';
import { DriverStatus } from '../../common/enums/driver-status.enum';
import { VehicleAssignmentStatus } from '../../common/enums/vehicle-assignment-status.enum';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { AuthGuard } from '@nestjs/passport';
import { OrderService } from '../order/order.service';
import { UpdateLocationDto } from './dto/update-location.dto';


@ApiTags('Driver Management')
@Controller('drivers')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class DriverController {
  constructor(
    private readonly driverService: DriverService,
    private readonly orderService: OrderService,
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

  @Get('balance')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: "Get driver's current balance (self only)" })
  @ApiResponse({ status: 200, description: 'Current driver balance returned.' })
  async getBalance(@Request() req) {
    if (req.user.role !== UserRole.DRIVER) {
      throw new ForbiddenException('Only drivers can check their own balance');
    }
    return { balance: await this.driverService.getDriverBalance(req.user.id) };
  }

  @Get(':id/balance')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Get any driver's balance (admin only)" })
  @ApiResponse({ status: 200, description: 'Driver balance returned.' })
  async getDriverBalanceById(@Param('id') id: string, @Request() req) {
    if (req.user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only admins can check other drivers\' balances');
    }
    return { balance: await this.driverService.getDriverBalance(id) };
  }

  @Get("all")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get all drivers with advanced filtering and pagination (Admin only)' })
  @ApiResponse({ status: 200, description: 'Return all drivers with filters applied.' })
  @ApiQuery({ name: 'status', enum: DriverStatus, required: false, description: 'Filter by driver approval status' })
  @ApiQuery({ name: 'vehicleAssignmentStatus', enum: VehicleAssignmentStatus, required: false, description: 'Filter by vehicle assignment status' })
  @ApiQuery({ name: 'location', type: String, required: false, description: 'Filter by location (city/area)' })
  @ApiQuery({ name: 'rating', type: Number, required: false, description: 'Filter by specific rating (0-5)', example: 4.5 })
  @ApiQuery({ name: 'isOnline', type: Boolean, required: false, description: 'Filter by online status' })
  @ApiQuery({ name: 'isAvailable', type: Boolean, required: false, description: 'Filter by availability status' })
  @ApiQuery({ name: 'isActive', type: Boolean, required: false, description: 'Filter by active status' })
  @ApiQuery({ name: 'search', type: String, required: false, description: 'Search by driver name or phone number' })
  @ApiQuery({ name: 'sortBy', type: String, required: false, description: 'Sort by field', example: 'averageRating' })
  @ApiQuery({ name: 'sortOrder', enum: ['ASC', 'DESC'], required: false, description: 'Sort order' })
  @ApiQuery({ name: 'page', type: Number, required: false, description: 'Page number', example: 1 })
  @ApiQuery({ name: 'limit', type: Number, required: false, description: 'Number of items per page', example: 10 })
  async findAll(@Query() filterDto: DriverFilterDto) {
    return this.driverService.findAllWithFilters(filterDto);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN,UserRole.DRIVER)
  @ApiOperation({ summary: 'Get driver by id (Admin & Driver)' })
  @ApiResponse({ status: 200, description: 'Return driver by id.' })

  async findOne(@Param('id') id: string, @Request() req) {
     // Drivers can only update their own profile
    if (req.user.role === UserRole.DRIVER && req.user.id !== id) {
      throw new ForbiddenException("You can only fetch your own profile");
    }
    return this.driverService.findById(id);
  }

  @Put('location')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: "Update driver's current location (self only)" })
  @ApiResponse({ status: 200, description: 'Driver location updated.' })
  async updateLocation(@Body() body: UpdateLocationDto, @Request() req) {
    console.log('updateLocation req.user:', req.user);
    if (req.user.role !== UserRole.DRIVER) {
      throw new ForbiddenException('Only drivers can update their own location');
    }
    await this.driverService.updateLocation(req.user.id, body.latitude, body.longitude);
    return { success: true };
  }

  @Get('locations')
  @Roles(UserRole.CUSTOMER, UserRole.DRIVER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get current location of all active drivers (accessible by any logged-in user)' })
  @ApiResponse({ status: 200, description: 'List of active drivers with their current locations.' })
  async getDriversLocations() {
    return {
      drivers: await this.driverService.getDriversCurrentLocation(),
      message: 'Active drivers locations retrieved successfully'
    };
  }

  @Get(':id/location')
  @Roles(UserRole.CUSTOMER, UserRole.DRIVER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get current location of a specific driver (accessible by any logged-in user)' })
  @ApiResponse({ status: 200, description: 'Driver location retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Driver not found or not active.' })
  async getDriverLocation(@Param('id') id: string) {
    return {
      driver: await this.driverService.getDriverCurrentLocation(id),
      message: 'Driver location retrieved successfully'
    };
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

  @Patch('online-status')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: "Set driver online (no body required)" })
  @ApiResponse({ status: 200, description: 'Driver online status set to true.' })
  async updateOnlineStatus(@Request() req) {
    if (req.user.role !== UserRole.DRIVER) {
      throw new ForbiddenException('Only drivers can set their online status');
    }
    const driver = await this.driverService.findById(req.user.id);
    if (!driver || driver.id !== req.user.id) {
      throw new ForbiddenException('You can only update your own status');
    }
    if (!driver.isOnline) {
      await this.driverService.update(driver.id, { isOnline: true });
    }
    // Fetch and return the updated driver
    const updatedDriver = await this.driverService.findById(req.user.id);
    return { message: 'Driver is now online', driver: updatedDriver };
  }

  @Post('topup')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: "Top up driver's balance" })
  @ApiResponse({ status: 200, description: 'Driver balance topped up.' })
  async topUpBalance(@Request() req, @Body('amount') amount: number) {
    if (req.user.role !== UserRole.DRIVER) {
      throw new ForbiddenException('Only drivers can top up their balance');
    }
    const driver = await this.driverService.topUpDriverBalance(req.user.id, amount);
    return { balance: driver.balance };
  }
} 