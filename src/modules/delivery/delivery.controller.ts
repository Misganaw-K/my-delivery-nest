import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, Request, Inject } from "@nestjs/common"
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from "@nestjs/swagger"

import { DeliveryService } from "./delivery.service"
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard"
import { RolesGuard } from "../../common/guards/roles.guard"
import { Roles } from "../../common/decorators/roles.decorator"
import { UserRole } from "../../common/enums/user-role.enum"
import { OrderStatus } from "../../common/enums/order-status.enum"

@ApiTags("Delivery")
@Controller("delivery")
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class DeliveryController {
  constructor(
    @Inject(DeliveryService)
    private readonly deliveryService: DeliveryService
  ) {}

  @Get("all-deliveries")
@Roles(UserRole.ADMIN)
@ApiOperation({ summary: "Get all deliveries", description: "Fetches all deliveries with optional filters: status, driverId, search, page, limit." })
@ApiResponse({ status: 200, description: "Deliveries retrieved successfully" })
async getAllDeliveries(
  @Query('driverId') driverId?: string,
  @Query('status') status?: string,
  @Query('search') search?: string,
  @Query('page') page?: string,
  @Query('limit') limit?: string,
) {
  const pageNum = page ? Number(page) : 1;
  const limitNum = limit ? Number(limit) : 10;

  return this.deliveryService.getAllDeliveries({
    driverId,
    status,
    search,
    page: pageNum,
    limit: limitNum,
  });
}


@Get("/:id")
@Roles(UserRole.ADMIN)
@ApiOperation({ summary: "Get delivery detail", description: "Fetch full detail of a delivery by ID, including order, driver, and customer info." })
@ApiResponse({ status: 200, description: "Delivery detail retrieved successfully" })
@ApiResponse({ status: 404, description: "Delivery not found" })
async getDeliveryDetail(@Param('id') id: string) {
  return this.deliveryService.getDeliveryDetailById(id);
}


  @Get("available-orders")
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: "Get available orders for driver (within a radius)", description: "Returns orders within the specified radius (km) from the driver's location. Query params: latitude, longitude, radius (km, default 50), page, limit." })
  @ApiResponse({ status: 200, description: "Available orders retrieved successfully" })
  async getAvailableOrders(
    @Query('latitude') latitude: string,
    @Query('longitude') longitude: string,
    @Request() req,
    @Query('radius') radius?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    if (!latitude || !longitude) {
      return { orders: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 }, reason: 'Latitude and longitude are required' };
    }
    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    const radiusNum = radius ? Number(radius) : 50;
    const pageNum = page ? Number(page) : 1;
    const limitNum = limit ? Number(limit) : 10;
    return this.deliveryService.getAvailableOrders(
      req.user.id,
      latNum,
      lngNum,
      radiusNum,
      pageNum,
      limitNum
    );
  }

  @Post("accept-order/:orderId")
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: "Accept an order for delivery" })
  @ApiResponse({ status: 201, description: "Order accepted successfully" })
  async acceptOrder(@Param('orderId') orderId: string, @Request() req) {
    console.log('acceptOrder controller orderId:', orderId);
    return this.deliveryService.acceptOrder(orderId, req.user.id)
  }

  @Put(':id/status/:status')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ 
    summary: 'Update delivery status',
    description: 'Driver can update delivery status (PICKED_UP, IN_TRANSIT, DELIVERED, FAILED)'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Delivery status updated successfully',
    schema: {
      example: {
        delivery: {
          id: 'delivery_id',
          orderId: 'order_id',
          driverId: 'driver_id',
          pickedUpAt: '2024-03-20T15:00:00Z',
          deliveredAt: null,
          isCompleted: false
        },
        order: {
          id: 'order_id',
          status: 'PICKED_UP',
        
        }
      }
    }
  })
  async updateDeliveryStatus(
    @Request() req,
    @Param('id') deliveryId: string,
    @Param('status') status: OrderStatus,
  ) {
    return this.deliveryService.updateDeliveryStatus(deliveryId, req.user.id, status);
  }

  @Put(':id/start')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Start delivery (sends OTP to sender/receiver)' })
  @ApiResponse({ status: 200, description: 'Delivery started, OTP sent' })
  async startDelivery(@Param('id') deliveryId: string, @Request() req) {
    return this.deliveryService.startDelivery(deliveryId, req.user.id);
  }

  @Post(':id/complete')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Complete delivery (requires OTP)' })
  @ApiResponse({ status: 200, description: 'Delivery completed after OTP verification' })
  async completeDelivery(@Param('id') deliveryId: string, @Request() req, @Body() body: { otp: string, destinationIndex?: number }) {
    return this.deliveryService.completeDeliveryWithOtp(deliveryId, body.otp, req.user.id, body.destinationIndex);
  }

  @Get("my-deliveries")
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: "Get driver deliveries" })
  @ApiResponse({ status: 200, description: "Deliveries retrieved successfully" })
  async getMyDeliveries(@Request() req, @Query('page') page: number | string = 1, @Query('limit') limit: number | string = 10) {
    const pageNum = Number(page) || 1;
    const limitNum = Number(limit) || 10;
    return this.deliveryService.getDriverDeliveries(req.user.id, pageNum, limitNum)
  }

  @Get("earnings")
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: "Get driver earnings" })
  @ApiResponse({ status: 200, description: "Earnings retrieved successfully" })
  async getEarnings(@Request() req, @Query('startDate') startDate?: string, @Query('endDate') endDate?: string) {
    const start = startDate ? new Date(startDate) : undefined
    const end = endDate ? new Date(endDate) : undefined

    return this.deliveryService.getDriverEarnings(req.user.id, start, end)
  }

  @Get("earnings/:period")
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: "Get driver earnings by period" })
  @ApiResponse({ status: 200, description: "Earnings by period retrieved successfully" })
  async getEarningsByPeriod(@Param('period') period: 'weekly' | 'monthly' | 'yearly', @Request() req) {
    return this.deliveryService.getDriverEarningsByPeriod(req.user.id, period)
  }


  @Get(':id/driver-location')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Get current driver location for a delivery (for customer tracking)' })
  @ApiResponse({ status: 200, description: 'Current driver location returned' })
  async getDriverLocation(@Param('id') deliveryId: string) {
    return this.deliveryService.getDriverLocationForDelivery(deliveryId);
  }

  @Put(':id/resend-otp')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Resend OTP for starting delivery (start trip)' })
  @ApiResponse({ status: 200, description: 'OTP resent to sender and receiver' })
  async resendStartDeliveryOtp(@Param('id') deliveryId: string, @Request() req) {
    return this.deliveryService.resendStartDeliveryOtp(deliveryId, req.user.id);
  }
}
