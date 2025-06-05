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

  @Get("available-orders")
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: "Get available orders for driver" })
  @ApiResponse({ status: 200, description: "Available orders retrieved successfully" })
  async getAvailableOrders(
    @Query('latitude') latitude: number,
    @Query('longitude') longitude: number,
    @Query('radius') radius: number = 10,
    @Request() req,
  ) {
    return this.deliveryService.getAvailableOrders(req.user.id, latitude, longitude, radius)
  }

  @Post("accept-order/:orderId")
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: "Accept an order for delivery" })
  @ApiResponse({ status: 201, description: "Order accepted successfully" })
  async acceptOrder(@Param('orderId') orderId: string, @Request() req) {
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
          // ... other order details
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

  @Get("my-deliveries")
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: "Get driver deliveries" })
  @ApiResponse({ status: 200, description: "Deliveries retrieved successfully" })
  async getMyDeliveries(@Request() req, @Query('page') page: number = 1, @Query('limit') limit: number = 10) {
    return this.deliveryService.getDriverDeliveries(req.user.id, page, limit)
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

  @Get('driver/current')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Get driver\'s current deliveries' })
  @ApiResponse({ status: 200, description: 'Current deliveries retrieved successfully' })
  async getCurrentDeliveries(
    @Request() req,
    @Query('page') page = 1,
    @Query('limit') limit = 10,
  ) {
    return this.deliveryService.getDriverDeliveries(req.user.id, page, limit);
  }
}
