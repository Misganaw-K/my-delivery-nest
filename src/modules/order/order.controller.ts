import { Controller, Post, Get, Put, Delete, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { OrderStatus } from '../../common/enums/order-status.enum';
import { CreateDriverInitiatedOrderDto } from './dto/create-driver-initiated-order.dto';
import { OrderFilterDto } from './dto/order-filter.dto';
import { DeliveryType } from '../../common/enums/delivery-type.enum';
import { TripType } from '../../common/enums/trip-type.enum';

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
  async createOrder(@Request() req, @Body() createOrderDto: CreateOrderDto) {
    console.log('Creating order with DTO:', JSON.stringify(createOrderDto, null, 2));
    console.log('User ID:', req.user.id);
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
  async cancelOrder(@Request() req, @Param('id') orderId: string) {
    return this.orderService.cancelOrder(orderId, req.user.id);
  }

  @Put(':id/accept')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Accept an order (Driver)' })
  @ApiResponse({ status: 200, description: 'Order accepted successfully' })
  async acceptOrder(@Request() req, @Param('id') orderId: string) {
    return this.orderService.acceptOrder(orderId, req.user.id);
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

  @Put(':id/confirm')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Confirm an order (Admin)' })
  @ApiResponse({ status: 200, description: 'Order confirmed successfully' })
  async confirmOrder(@Param('id') orderId: string) {
    return this.orderService.confirmOrder(orderId);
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

  @Post('driver-initiated/add')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Create a driver-initiated order' })
  @ApiResponse({ status: 201, description: 'Driver-initiated order created successfully' })
  async createDriverInitiatedOrder(@Request() req, @Body() createDriverInitiatedOrderDto: CreateDriverInitiatedOrderDto) {
    return this.orderService.createDriverInitiatedOrder(req.user.id, createDriverInitiatedOrderDto);
  }
}
