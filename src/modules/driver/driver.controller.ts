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
import { OrderService } from '../order/order.service';


@ApiTags('Driver Management')
@Controller('drivers')
@UseGuards(JwtAuthGuard, RolesGuard, AuthGuard('jwt'))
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

  @Get('profile')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: "Get driver's own profile" })
  @ApiResponse({ status: 200, description: "Profile retrieved successfully" })
  async getProfile(@Request() req) {
    return this.driverService.findById(req.user.id);
  }

  @Get("all")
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
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get driver by id (Admin & Driver)' })
  @ApiResponse({ status: 200, description: 'Return driver by id.' })
  async findOne(@Param('id') id: string, @Request() req) {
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
  @ApiOperation({ summary: "Toggle driver's online/offline status (no body required)" })
  @ApiResponse({ status: 200, description: 'Driver online status toggled.' })
  async updateOnlineStatus(@Request() req) {
    // Debug log to help diagnose driver lookup issues
    //console.log('req.user:', req.user);
    if (req.user.role !== UserRole.DRIVER) {
      throw new ForbiddenException('Only drivers can toggle their online status');
    }
    const driver = await this.driverService.findById(req.user.id);
    //console.log("driver",driver)
    if (!driver || driver.id !== req.user.id) {
      throw new ForbiddenException('You can only toggle your own status');
    }
    const newStatus = !driver.isOnline;
    return this.driverService.update(driver.id, { isOnline: newStatus });
  }
} 