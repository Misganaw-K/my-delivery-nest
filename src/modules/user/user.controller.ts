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

}
