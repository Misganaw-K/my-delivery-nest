import { Controller, Get, Put, Body, Param, Query, UseGuards, Request, Inject } from "@nestjs/common"
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from "@nestjs/swagger"

import { UserService } from "./user.service"
import { CustomerService } from "../customer/customer.service"
import { DriverService } from "../driver/driver.service"
import { UpdateUserDto } from "./dto/update-user.dto"
import { UserFilterDto } from "./dto/user-filter.dto"
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard"
import { RolesGuard } from "../../common/guards/roles.guard"
import { Roles } from "../../common/decorators/roles.decorator"
import { UserRole } from "../../common/enums/user-role.enum"

@ApiTags("Users")
@Controller("users")
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class UserController {
  constructor(
    @Inject(UserService)
    private readonly userService: UserService,
    @Inject(CustomerService)
    private readonly customerService: CustomerService,
    @Inject(DriverService)
    private readonly driverService: DriverService
  ) {}

  // Profile management
  @Get("profile")
  @ApiOperation({ summary: "Get user profile" })
  @ApiResponse({ status: 200, description: "Profile retrieved successfully" })
  async getProfile(@Request() req: any) {
    const userId = req.user.id;
    return this.userService.getUserProfile(userId);
  }

  @Put("profile")
  @ApiOperation({ summary: "Update user profile" })
  @ApiResponse({ status: 200, description: "Profile updated successfully" })
  async updateProfile(@Body() updateUserDto: UpdateUserDto, @Request() req) {
    const userId = req.user.id
    return this.userService.updateUserProfile(userId, updateUserDto)
  }

  // User management (Admin)
  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Get all users with filtering and pagination (Admin only)" })
  @ApiResponse({ status: 200, description: "Users retrieved successfully" })
  async getAllUsers(@Query() filterDto: UserFilterDto) {
    return this.userService.getAllUsers(filterDto)
  }

  @Get(":id")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Get user by ID (Admin only)" })
  @ApiResponse({ status: 200, description: "User retrieved successfully" })
  async getUserById(@Param("id") id: string) {
    return this.userService.getUserById(id)
  }

  @Put(":id/toggle-status")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Toggle user active status (Admin only)" })
  @ApiResponse({ status: 200, description: "User status updated successfully" })
  async toggleUserStatus(@Param("id") id: string) {
    return this.userService.toggleUserStatus(id)
  }

  @Get("by-role/:role")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Get users by role (Admin only)" })
  @ApiResponse({ status: 200, description: "Users retrieved successfully" })
  async getUsersByRole(@Param("role") role: UserRole) {
    return this.userService.getUsersByRole(role)
  }

  // Customer history
  @Get("customer/:id/history")
  @Roles(UserRole.ADMIN, UserRole.CUSTOMER)
  @ApiOperation({ summary: "Get customer order history" })
  @ApiResponse({ status: 200, description: "Customer history retrieved successfully" })
  async getCustomerHistory(
    @Param("id") customerId: string,
    @Query("page") page: number = 1,
    @Query("limit") limit: number = 10,
    @Request() req: any,
  ) {
    // Customers can only view their own history
    if (req.user.role === UserRole.CUSTOMER && req.user.id !== customerId) {
      customerId = req.user.id
    }

    return this.customerService.getOrderHistory(customerId, page, limit)
  }

  @Get("customer/:id/stats")
  @Roles(UserRole.ADMIN, UserRole.CUSTOMER)
  @ApiOperation({ summary: "Get customer statistics" })
  @ApiResponse({ status: 200, description: "Customer stats retrieved successfully" })
  async getCustomerStats(@Param("id") customerId: string, @Request() req: any) {
    // Customers can only view their own stats
    if (req.user.role === UserRole.CUSTOMER && req.user.id !== customerId) {
      customerId = req.user.id
    }

    return this.customerService.getCustomerStats(customerId)
  }

  // Driver history
  @Get("driver/:id/history")
  @Roles(UserRole.ADMIN, UserRole.DRIVER)
  @ApiOperation({ summary: "Get driver delivery history" })
  @ApiResponse({ status: 200, description: "Driver history retrieved successfully" })
  async getDriverHistory(
    @Param("id") driverId: string,
    @Query("page") page: number = 1,
    @Query("limit") limit: number = 10,
    @Request() req: any,
  ) {
    // Drivers can only view their own history
    if (req.user.role === UserRole.DRIVER && req.user.id !== driverId) {
      driverId = req.user.id
    }

    return this.driverService.getDeliveryHistory(driverId, page, limit)
  }

  @Get("driver/:id/stats")
  @Roles(UserRole.ADMIN, UserRole.DRIVER)
  @ApiOperation({ summary: "Get driver statistics" })
  @ApiResponse({ status: 200, description: "Driver stats retrieved successfully" })
  async getDriverStats(@Param("id") driverId: string, @Request() req: any) {
    // Drivers can only view their own stats
    if (req.user.role === UserRole.DRIVER && req.user.id !== driverId) {
      driverId = req.user.id
    }

    return this.driverService.getDriverStats(driverId)
  }
}
