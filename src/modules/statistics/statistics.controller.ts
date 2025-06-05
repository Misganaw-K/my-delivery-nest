import { Controller, Get, Query, UseGuards, Inject } from "@nestjs/common"
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from "@nestjs/swagger"

import { StatisticsService } from "./statistics.service"
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard"
import { RolesGuard } from "../../common/guards/roles.guard"
import { Roles } from "../../common/decorators/roles.decorator"
import { UserRole } from "../../common/enums/user-role.enum"

@ApiTags("Statistics")
@Controller("statistics")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@ApiBearerAuth()
export class StatisticsController {
  constructor(
    @Inject(StatisticsService)
    private readonly statisticsService: StatisticsService
  ) {}

  @Get("dashboard")
  @ApiOperation({ summary: "Get dashboard statistics" })
  @ApiResponse({ status: 200, description: "Dashboard statistics retrieved successfully" })
  async getDashboardStats() {
    return this.statisticsService.getDashboardStats()
  }

  @Get('orders-by-period')
  @ApiOperation({ summary: 'Get order statistics by period' })
  @ApiResponse({ status: 200, description: 'Order statistics retrieved successfully' })
  async getOrderStatsByPeriod(@Query('period') period: string = 'daily') {
    return this.statisticsService.getOrderStatsByPeriod(period as 'daily' | 'weekly' | 'monthly');
  }

  @Get('top-drivers')
  @ApiOperation({ summary: 'Get top performing drivers' })
  @ApiResponse({ status: 200, description: 'Top drivers retrieved successfully' })
  async getTopDrivers(@Query('limit') limit: number = 10) {
    return this.statisticsService.getTopDrivers(limit);
  }

  @Get('top-customers')
  @ApiOperation({ summary: 'Get top customers by spending' })
  @ApiResponse({ status: 200, description: 'Top customers retrieved successfully' })
  async getTopCustomers(@Query('limit') limit: number = 10) {
    return this.statisticsService.getTopCustomers(limit);
  }

  @Get("revenue-by-delivery-type")
  @ApiOperation({ summary: "Get revenue breakdown by delivery type" })
  @ApiResponse({ status: 200, description: "Revenue statistics retrieved successfully" })
  async getRevenueByDeliveryType() {
    return this.statisticsService.getRevenueByDeliveryType()
  }
}
