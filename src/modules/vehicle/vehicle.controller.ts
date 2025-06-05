import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, Request, Inject, BadRequestException } from "@nestjs/common"
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from "@nestjs/swagger"

import { VehicleService } from "./vehicle.service"
import { CreateVehicleDto } from "./dto/create-vehicle.dto"
import { AdminCreateVehicleDto } from "./dto/admin-create-vehicle.dto"
import { UpdateVehicleDto } from "./dto/update-vehicle.dto"
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard"
import { RolesGuard } from "../../common/guards/roles.guard"
import { Roles } from "../../common/decorators/roles.decorator"
import { UserRole } from "../../common/enums/user-role.enum"
import { VehicleStatus } from "../../common/enums/vehicle-status.enum"

@ApiTags("Vehicles")
@Controller("vehicles")
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class VehicleController {
  constructor(
    @Inject(VehicleService)
    private readonly vehicleService: VehicleService
  ) {}

  @Get("admin-dashboard")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Get admin's vehicle dashboard data" })
  @ApiResponse({ status: 200, description: "Admin dashboard data retrieved successfully" })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getAdminDashboard(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10
  ) {
    return this.vehicleService.getAdminDashboardData(page, limit);
  }

  @Post()
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: "Register a new vehicle (Driver)" })
  @ApiResponse({ status: 201, description: "Vehicle registered successfully" })
  async createVehicle(@Body() createVehicleDto: CreateVehicleDto, @Request() req) {
    return this.vehicleService.createVehicle(createVehicleDto, req.user.id);
  }

  @Post('admin/register')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Register a new vehicle for a driver (Admin only)" })
  @ApiResponse({ status: 201, description: "Vehicle registered successfully" })
  async adminCreateVehicle(@Body() adminCreateVehicleDto: AdminCreateVehicleDto) {
    return this.vehicleService.createVehicle(adminCreateVehicleDto, adminCreateVehicleDto.driverId, true);
  }

  @Get('my-vehicle')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Get driver vehicle' })
  @ApiResponse({ status: 200, description: 'Vehicle retrieved successfully' })
  async getMyVehicle(@Request() req) {
    return this.vehicleService.getDriverVehicle(req.user.id);
  }

  @Put(":id")
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: "Update vehicle details" })
  @ApiResponse({ status: 200, description: "Vehicle updated successfully" })
  async updateVehicle(@Param('id') id: string, @Body() updateVehicleDto: UpdateVehicleDto, @Request() req) {
    return this.vehicleService.updateVehicle(id, updateVehicleDto, req.user.id)
  }

  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Get all vehicles (Admin only)" })
  @ApiResponse({ status: 200, description: "Vehicles retrieved successfully" })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: VehicleStatus })
  async getAllVehicles(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('status') status?: VehicleStatus,
  ) {
    return this.vehicleService.getAllVehicles(page, limit, status)
  }

  @Put(':id/approve')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Approve vehicle (Admin only)' })
  @ApiResponse({ status: 200, description: 'Vehicle approved successfully' })
  async approveVehicle(@Param('id') id: string) {
    return this.vehicleService.approveVehicle(id);
  }

  @Put(":id/reject")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Reject vehicle (Admin only)" })
  @ApiResponse({ status: 200, description: "Vehicle rejected successfully" })
  async rejectVehicle(@Param('id') id: string, @Body() body: { reason: string }) {
    return this.vehicleService.rejectVehicle(id, body.reason)
  }

  @Put(":id/suspend")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Suspend vehicle (Admin only)" })
  @ApiResponse({ status: 200, description: "Vehicle suspended successfully" })
  async suspendVehicle(@Param('id') id: string, @Body() body: { reason: string }) {
    return this.vehicleService.suspendVehicle(id, body.reason)
  }
}
