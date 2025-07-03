import { Controller, Post, Get, Put, Delete, Body, Param, Query, UseGuards, Request, UseInterceptors, UploadedFiles, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdatePaymentTypeDto } from './dto/update-payment-type.dto';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { OrderStatus } from '../../common/enums/order-status.enum';
import { PaymentType } from '../../common/enums/payment-type.enum';
import { CreateDriverInitiatedOrderDto } from './dto/create-driver-initiated-order.dto';
import { OrderFilterDto } from './dto/order-filter.dto';
import { DeliveryType } from '../../common/enums/delivery-type.enum';
import { TripType } from '../../common/enums/trip-type.enum';
import { RateDeliveryDto } from './dto/rate-delivery.dto';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { CreateSelfOrderDto } from './dto/create-self-order.dto';

@ApiTags('Orders')
@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post('add')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Create a new order' })
  @ApiResponse({ 
    status: 201, 
    description: 'Order created successfully',
    schema: {
      example: {
        id: '123e4567-e89b-12d3-a456-426614174000',
        customerId: '123e4567-e89b-12d3-a456-426614174001',
        pickupAddress: '123 Main St',
        pickupLatitude: 40.7128,
        pickupLongitude: -74.006,
        deliveryAddress: '456 Park Ave',
        deliveryLatitude: 40.7589,
        deliveryLongitude: -73.9851,
        deliveryType: 'STANDARD',
        paymentType: 'CASH_ON_DELIVERY',
        amount: 25.50,
        discount: 0,
        finalAmount: 25.50,
        status: 'PENDING',
        estimatedDistance: 5.2,
        estimatedDuration: 15,
        createdAt: '2024-03-20T15:00:00Z',
        updatedAt: '2024-03-20T15:00:00Z'
      }
    }
  })
  @UseInterceptors(FileFieldsInterceptor([
    { name: 'itemPhotos[0]', maxCount: 10 },
    { name: 'itemPhotos[1]', maxCount: 10 },
    { name: 'itemPhotos[2]', maxCount: 10 },
    { name: 'itemPhotos[3]', maxCount: 10 },
    { name: 'itemPhotos[4]', maxCount: 10 },
    { name: 'destinationItemPhotos[0][0]', maxCount: 10 },
    { name: 'destinationItemPhotos[0][1]', maxCount: 10 },
    { name: 'destinationItemPhotos[1][0]', maxCount: 10 },
    { name: 'destinationItemPhotos[1][1]', maxCount: 10 },
    { name: 'destinationItemPhotos[2][0]', maxCount: 10 },
    { name: 'destinationItemPhotos[2][1]', maxCount: 10 },
  ], {
    storage: diskStorage({
      destination: './uploads/order-items',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
      }
    }),
    fileFilter: (req, file, cb) => {
      if (!file.originalname.match(/\.(jpg|jpeg|png)$/)) {
        return cb(new Error('Only image files are allowed!'), false);
      }
      cb(null, true);
    },
    limits: {
      fileSize: 5 * 1024 * 1024 // 5MB limit
    }
  }))
  async createOrder(
    @Request() req,
    @Body() createOrderDto: any,
    @UploadedFiles() files: Record<string, Express.Multer.File[]>
  ) {
    // Coerce isOrderForOthers to boolean if sent as string
    if (typeof createOrderDto.isOrderForOthers === 'string') {
      createOrderDto.isOrderForOthers = createOrderDto.isOrderForOthers === 'true';
    }
    // Support bracketed form fields for items (items[0][name], etc.)
    if (!createOrderDto.items && Object.keys(createOrderDto).some(key => key.startsWith('items['))) {
      // Parse bracketed fields into items array
      const items: any[] = [];
      Object.keys(createOrderDto).forEach(key => {
        const match = key.match(/^items\[(\d+)\]\[(\w+)\]$/);
        if (match) {
          const idx = parseInt(match[1], 10);
          const field = match[2];
          if (!items[idx]) items[idx] = {};
          items[idx][field] = createOrderDto[key];
          delete createOrderDto[key];
        }
      });
      createOrderDto.items = items;
    } else if (typeof createOrderDto.items === 'string') {
      try {
        createOrderDto.items = JSON.parse(createOrderDto.items);
      } catch (e) {
        // ignore, let validation fail
      }
    }
    // Parse destinations if sent as JSON string
    if (typeof createOrderDto.destinations === 'string') {
      try {
        createOrderDto.destinations = JSON.parse(createOrderDto.destinations);
      } catch (e) {
        throw new BadRequestException('Invalid destinations JSON');
      }
    }
    // Map uploaded files to the correct DTO fields for single-destination items ONLY if isOrderForOthers is true
    if (createOrderDto.items) {
      if (createOrderDto.isOrderForOthers) {
        createOrderDto.items.forEach((item, idx) => {
          const key = `itemPhotos[${idx}]`;
          if (files[key]) {
            item.photos = files[key].map(f => `/uploads/order-items/${f.filename}`);
          }
        });
      } else {
        // If not for others, ensure no photos are set
        createOrderDto.items.forEach(item => {
          item.photos = [];
        });
      }
    }
    // Map uploaded files to the correct DTO fields for multi-destination items
    if (createOrderDto.destinations) {
      createOrderDto.destinations.forEach((dest, destIdx) => {
        if (dest.items) {
          dest.items.forEach((item, itemIdx) => {
            const key = `destinationItemPhotos[${destIdx}][${itemIdx}]`;
            if (files[key]) {
              item.photos = files[key].map(f => `/uploads/order-items/${f.filename}`);
            }
          });
        }
      });
    }
    return this.orderService.createOrder(req.user.id, createOrderDto);
  }

  @Get()
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Get customer orders with filters' })
  @ApiResponse({ status: 200, description: 'Orders retrieved successfully' })
  @ApiQuery({ name: 'status', enum: OrderStatus, required: false })
  @ApiQuery({ name: 'deliveryType', enum: DeliveryType, required: false })
  @ApiQuery({ name: 'tripType', enum: TripType, required: false })
  @ApiQuery({ name: 'search', type: String, required: false, description: 'Search by address or receiver name' })
  @ApiQuery({ name: 'page', type: Number, required: false, example: 1 })
  @ApiQuery({ name: 'limit', type: Number, required: false, example: 10 })
  async getCustomerOrders(
    @Request() req,
    @Query() filterDto: OrderFilterDto,
  ) {
    return this.orderService.getCustomerOrders(req.user.id, filterDto);
  }

  @Get('payment-type/:paymentType')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get orders by payment type' })
  @ApiResponse({ status: 200, description: 'Orders retrieved successfully' })
  @ApiQuery({ name: 'status', enum: OrderStatus, required: false })
  @ApiQuery({ name: 'deliveryType', enum: DeliveryType, required: false })
  @ApiQuery({ name: 'tripType', enum: TripType, required: false })
  @ApiQuery({ name: 'search', type: String, required: false, description: 'Search by address or receiver name' })
  @ApiQuery({ name: 'page', type: Number, required: false, example: 1 })
  @ApiQuery({ name: 'limit', type: Number, required: false, example: 10 })
  async getOrdersByPaymentType(
    @Param('paymentType') paymentType: PaymentType,
    @Query() filterDto: OrderFilterDto,
  ) {
    return this.orderService.getOrdersByPaymentType(paymentType, filterDto);
  }

  @Get('statistics/payment')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get payment statistics' })
  @ApiResponse({ status: 200, description: 'Payment statistics retrieved successfully' })
  async getPaymentStatistics() {
    return this.orderService.getPaymentStatistics();
  }

  @Get('available/nearby')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Get nearby available orders (Driver)' })
  @ApiResponse({ status: 200, description: 'Available orders retrieved successfully' })
  async getNearbyOrders(
    @Request() req,
    @Query('latitude') latitude: number,
    @Query('longitude') longitude: number,
    @Query('radius') radius = 10,
  ) {
    return this.orderService.getNearbyOrders(req.user.id, latitude, longitude, radius);
  }

  @Get('driver')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Get driver orders with filters' })
  @ApiResponse({ status: 200, description: 'Orders retrieved successfully' })
  @ApiQuery({ name: 'status', enum: OrderStatus, required: false })
  @ApiQuery({ name: 'deliveryType', enum: DeliveryType, required: false })
  @ApiQuery({ name: 'tripType', enum: TripType, required: false })
  @ApiQuery({ name: 'search', type: String, required: false, description: 'Search by address or receiver name' })
  @ApiQuery({ name: 'page', type: Number, required: false, example: 1 })
  @ApiQuery({ name: 'limit', type: Number, required: false, example: 10 })
  async getDriverOrders(
    @Request() req,
    @Query() filterDto: OrderFilterDto,
  ) {
    return this.orderService.getDriverOrders(req.user.id, filterDto);
  }

  @Get('driver/accepted')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Get orders accepted by driver (both driver-initiated and customer-initiated)' })
  @ApiResponse({ status: 200, description: 'Orders retrieved successfully' })
  @ApiQuery({ name: 'status', enum: OrderStatus, required: false })
  @ApiQuery({ name: 'deliveryType', enum: DeliveryType, required: false })
  @ApiQuery({ name: 'tripType', enum: TripType, required: false })
  @ApiQuery({ name: 'orderType', enum: ['driver-initiated', 'customer-initiated'], required: false })
  @ApiQuery({ name: 'search', type: String, required: false, description: 'Search by address, sender, or receiver name' })
  @ApiQuery({ name: 'page', type: Number, required: false, example: 1 })
  @ApiQuery({ name: 'limit', type: Number, required: false, example: 10 })
  async getOrdersByDriverId(
    @Request() req,
    @Query() filterDto: OrderFilterDto,
  ) {
    return this.orderService.getOrdersByDriverId(req.user.id, filterDto);
  }

  @Get('admin/all')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get all orders with advanced filtering and pagination (Admin)' })
  @ApiResponse({ status: 200, description: 'Orders retrieved successfully' })
  @ApiQuery({ name: 'status', enum: OrderStatus, required: false })
  @ApiQuery({ name: 'deliveryType', enum: DeliveryType, required: false })
  @ApiQuery({ name: 'tripType', enum: TripType, required: false })
  @ApiQuery({ name: 'paymentType', enum: PaymentType, required: false })
  @ApiQuery({ name: 'orderType', enum: ['driver-initiated', 'customer-initiated'], required: false })
  @ApiQuery({ name: 'driverId', type: String, required: false })
  @ApiQuery({ name: 'customerId', type: String, required: false })
  @ApiQuery({ name: 'startDate', type: String, required: false, example: '2024-01-01' })
  @ApiQuery({ name: 'endDate', type: String, required: false, example: '2024-01-31' })
  @ApiQuery({ name: 'search', type: String, required: false, description: 'Search by address, names, etc.' })
  @ApiQuery({ name: 'page', type: Number, required: false, example: 1 })
  @ApiQuery({ name: 'limit', type: Number, required: false, example: 10 })
  async getAllOrdersWithFilters(
    @Query() filterDto: OrderFilterDto,
  ) {
    return this.orderService.getAllOrdersWithFilters(filterDto);
  }

  @Get('admin/driver/:driverId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get orders by specific driver ID (Admin)' })
  @ApiResponse({ status: 200, description: 'Orders retrieved successfully' })
  @ApiQuery({ name: 'status', enum: OrderStatus, required: false })
  @ApiQuery({ name: 'deliveryType', enum: DeliveryType, required: false })
  @ApiQuery({ name: 'tripType', enum: TripType, required: false })
  @ApiQuery({ name: 'orderType', enum: ['driver-initiated', 'customer-initiated'], required: false })
  @ApiQuery({ name: 'search', type: String, required: false, description: 'Search by address, sender, or receiver name' })
  @ApiQuery({ name: 'page', type: Number, required: false, example: 1 })
  @ApiQuery({ name: 'limit', type: Number, required: false, example: 10 })
  async getOrdersByDriverIdAdmin(
    @Param('driverId') driverId: string,
    @Query() filterDto: OrderFilterDto,
  ) {
    return this.orderService.getOrdersByDriverId(driverId, filterDto);
  }

  @Get('statistics/completion')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get order completion statistics' })
  @ApiResponse({ status: 200, description: 'Order completion statistics retrieved successfully' })
  async getOrderCompletionStats() {
    return this.orderService.getOrderCompletionStats();
  }

  @Get(':id')
  @Roles(UserRole.CUSTOMER, UserRole.DRIVER)
  @ApiOperation({ summary: 'Get order by ID' })
  @ApiResponse({ status: 200, description: 'Order retrieved successfully' })
  async getOrderById(@Request() req, @Param('id') orderId: string) {
    return this.orderService.getOrderById(orderId, req.user.id);
  }

  @Put(':id/cancel')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Cancel an order' })
  @ApiResponse({ status: 200, description: 'Order cancelled successfully' })
  async cancelOrder(@Request() req, @Param('id') orderId: string, @Body() cancelOrderDto: CancelOrderDto) {
    return this.orderService.cancelOrder(orderId, req.user.id, cancelOrderDto.cancellationReason);
  }

  @Put(':id/payment-type')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Update payment type for an order' })
  @ApiResponse({ status: 200, description: 'Payment type updated successfully' })
  async updatePaymentType(
    @Param('id') orderId: string,
    @Request() req,
    @Body() updatePaymentTypeDto: UpdatePaymentTypeDto,
  ) {
    return this.orderService.updatePaymentType(orderId, req.user.id, updatePaymentTypeDto);
  }

  @Put(':id/accept')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Accept an order (Driver)' })
  @ApiResponse({ status: 200, description: 'Order accepted successfully' })
  async acceptOrder(@Request() req, @Param('id') orderId: string) {
    return this.orderService.acceptOrder(orderId, req.user.id);
  }

  @Put(':id/confirm')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Confirm an order (Admin)' })
  @ApiResponse({ status: 200, description: 'Order confirmed successfully' })
  async confirmOrder(@Param('id') orderId: string) {
    return this.orderService.confirmOrder(orderId);
  }

  @Post('driver-initiated/add')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Create a new order' })
  @ApiResponse({ 
    status: 201, 
    description: 'Order created successfully',
    schema: {
      example: {
        id: '123e4567-e89b-12d3-a456-426614174000',
        customerId: '123e4567-e89b-12d3-a456-426614174001',
        pickupAddress: '123 Main St',
        pickupLatitude: 40.7128,
        pickupLongitude: -74.006,
        deliveryAddress: '456 Park Ave',
        deliveryLatitude: 40.7589,
        deliveryLongitude: -73.9851,
        deliveryType: 'STANDARD',
        paymentType: 'CASH_ON_DELIVERY',
        amount: 25.50,
        discount: 0,
        finalAmount: 25.50,
        status: 'PENDING',
        estimatedDistance: 5.2,
        estimatedDuration: 15,
        createdAt: '2024-03-20T15:00:00Z',
        updatedAt: '2024-03-20T15:00:00Z'
      }
    }
  })
  @UseInterceptors(FileFieldsInterceptor([
    // Accept files for items[].photos and destinations[].items[].photos
    { name: 'itemPhotos[0]', maxCount: 10 },
    { name: 'itemPhotos[1]', maxCount: 10 },
    { name: 'itemPhotos[2]', maxCount: 10 },
    { name: 'itemPhotos[3]', maxCount: 10 },
    { name: 'itemPhotos[4]', maxCount: 10 },
    { name: 'destinationItemPhotos[0][0]', maxCount: 10 },
    { name: 'destinationItemPhotos[0][1]', maxCount: 10 },
    { name: 'destinationItemPhotos[1][0]', maxCount: 10 },
    { name: 'destinationItemPhotos[1][1]', maxCount: 10 },
    { name: 'destinationItemPhotos[2][0]', maxCount: 10 },
    { name: 'destinationItemPhotos[2][1]', maxCount: 10 },
    
  ], {
    storage: diskStorage({
      destination: './uploads/order-items',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
      }
    }),
    fileFilter: (req, file, cb) => {
      if (!file.originalname.match(/\.(jpg|jpeg|png)$/)) {
        return cb(new Error('Only image files are allowed!'), false);
      }
      cb(null, true);
    },
    limits: {
      fileSize: 5 * 1024 * 1024 // 5MB limit
    }
  }))
  async driverOrders(
    @Request() req,
    @Body() createOrderDto: any,
    @UploadedFiles() files: Record<string, Express.Multer.File[]>
  ) {
    // Always set isOrderForOthers to true for driver-initiated orders
    createOrderDto.isOrderForOthers = true;
    // Coerce isOrderForOthers to boolean if sent as string (for robustness)
    if (typeof createOrderDto.isOrderForOthers === 'string') {
      createOrderDto.isOrderForOthers = createOrderDto.isOrderForOthers === 'true';
    }
    // Parse destinations if sent as JSON string
    if (typeof createOrderDto.destinations === 'string') {
      try {
        createOrderDto.destinations = JSON.parse(createOrderDto.destinations);
      } catch (e) {
        throw new BadRequestException('Invalid destinations JSON');
      }
    }
    // Map uploaded files to the correct DTO fields for single-destination items ONLY if isOrderForOthers is true
    if (createOrderDto.items) {
      if (createOrderDto.isOrderForOthers) {
        createOrderDto.items.forEach((item, idx) => {
          const key = `itemPhotos[${idx}]`;
          if (files[key]) {
            item.photos = files[key].map(f => `/uploads/order-items/${f.filename}`);
          }
        });
      } else {
        // If not for others, ensure no photos are set
        createOrderDto.items.forEach(item => {
          item.photos = [];
        });
      }
    }
    // Map uploaded files to the correct DTO fields for multi-destination items
    if (createOrderDto.destinations) {
      createOrderDto.destinations.forEach((dest, destIdx) => {
        if (dest.items) {
          dest.items.forEach((item, itemIdx) => {
            const key = `destinationItemPhotos[${destIdx}][${itemIdx}]`;
            if (files[key]) {
              item.photos = files[key].map(f => `/uploads/order-items/${f.filename}`);
            }
          });
        }
      });
    }
    return this.orderService.createDriverInitiatedOrder(req.user.id, createOrderDto);
  }
 

  @Post(':id/rate')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Rate delivery service' })
  @ApiResponse({ status: 201, description: 'Delivery rated successfully' })
  async rateDelivery(
    @Param('id') orderId: string,
    @Request() req,
    @Body() rateDeliveryDto: RateDeliveryDto,
  ) {
    return this.orderService.rateDelivery(
      orderId,
      req.user.id,
      rateDeliveryDto.rating,
      rateDeliveryDto.feedback,
    );
  }

  @Post('call-center/add')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a call center order (admin-initiated, all trip types, form-data supported)' })
  @ApiResponse({ status: 201, description: 'Call center order created successfully' })
  @UseInterceptors(FileFieldsInterceptor([])) // Accept form-data, no files expected by default
  async createCallCenterOrder(
    @Request() req,
    @Body() createDriverInitiatedOrderDto: CreateDriverInitiatedOrderDto,
    @UploadedFiles() files: Record<string, Express.Multer.File[]>
  ) {
    return this.orderService.createCallCenterOrder(req.user.id, createDriverInitiatedOrderDto);
  }

  @Put(':id/pickup')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Mark order as picked up (in transit)' })
  @ApiResponse({ status: 200, description: 'Order is now in transit' })
  async pickupOrder(@Request() req, @Param('id') orderId: string) {
    return this.orderService.pickupOrder(orderId, req.user.id);
  }
}
