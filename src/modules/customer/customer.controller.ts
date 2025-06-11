import { Controller, Get, Patch, Param, Delete, Body, Request, UseGuards, Query, ForbiddenException } from "@nestjs/common"
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiConsumes } from "@nestjs/swagger"
import { CustomerService } from "./customer.service"
import { UpdateCustomerDto } from "./dto/update-customer.dto"
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard"
import { RolesGuard } from "../../common/guards/roles.guard"
import { Roles } from "../../common/decorators/roles.decorator"
import { UserRole } from "../../common/enums/user-role.enum"
import { FileInterceptor } from "@nestjs/platform-express"
import { diskStorage } from "multer"
import { extname } from "path"
import { UploadedFile } from "@nestjs/common"
import { UpdateCustomerProfileDto } from "./dto/update-customer-profile.dto"
import { UseInterceptors } from "@nestjs/common"

@ApiTags("Customer Management")
@Controller("customers")
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  @Get("dashboard")
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: "Get customer's dashboard data" })
  @ApiResponse({ status: 200, description: "Dashboard data retrieved successfully" })
  async getCustomerDashboard(@Request() req) {
    return this.customerService.getDashboardData(req.user.id)
  }

  @Get("admin-dashboard")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Get admin's customer dashboard data" })
  @ApiResponse({ status: 200, description: "Admin dashboard data retrieved successfully" })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getAdminDashboard(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10
  ) {
    return this.customerService.getAdminDashboardData(page, limit)
  }

  @Get("profile")
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: "Get current customer's profile" })
  @ApiResponse({ status: 200, description: "Profile retrieved successfully" })
  async getProfile(@Request() req) {
    return this.customerService.findOne(req.user.id)
  }

  @Patch("profile")
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: "Update current customer's profile" })
  @ApiResponse({ 
    status: 200, 
    description: "Profile updated successfully",
    schema: {
      example: {
        id: "uuid",
        fullName: "John Doe",
        email: "john@example.com",
        phoneNumber: "+251911234567",
        address: "123 Main St",
        latitude: 40.7128,
        longitude: -74.006,
        isPhoneVerified: true,
        isProfileComplete: true,
        isActive: true,
        createdAt: "2025-06-05T08:52:48.000Z",
        updatedAt: "2025-06-05T08:52:48.000Z"
      }
    }
  })
  async updateProfile(@Request() req, @Body() updateCustomerDto: UpdateCustomerDto) {
    return this.customerService.update(req.user.id, updateCustomerDto)
  }

  @Patch("profile/photo")
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: "Update customer profile with photo" })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({ status: 200, description: "Profile photo updated successfully" })
  @ApiResponse({ status: 400, description: "Invalid file type or size" })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  @UseInterceptors(FileInterceptor('profileImage', {
    storage: diskStorage({
      destination: './uploads/profiles',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
        cb(null, `${uniqueSuffix}${extname(file.originalname)}`)
      }
    }),
    fileFilter: (req, file, cb) => {
      if (!file.originalname.match(/\.(jpg|jpeg|png)$/)) {
        return cb(new Error('Only image files are allowed!'), false)
      }
      cb(null, true)
    },
    limits: {
      fileSize: 5 * 1024 * 1024 // 5MB limit
    }
  }))
  async updateProfilePhoto(
    @Request() req,
    @UploadedFile() file: Express.Multer.File,
    @Body() updateCustomerProfileDto: UpdateCustomerProfileDto
  ) {
    const profileData = {
      ...updateCustomerProfileDto,
      profileImage: file ? `/uploads/profiles/${file.filename}` : undefined
    }
    return this.customerService.update(req.user.id, profileData)
  }

  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Get all customers (Admin only)" })
  @ApiResponse({ status: 200, description: "Customers retrieved successfully" })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10
  ) {
    return this.customerService.findAll(page, limit)
  }

  @Get(":id")
  @Roles(UserRole.ADMIN, UserRole.CUSTOMER)
  @ApiOperation({ summary: "Get customer by ID (Admin and Customer)" })
  @ApiResponse({ status: 200, description: "Customer retrieved successfully" })
  async findOne(@Param("id") id: string, @Request() req) {
    // Customers can only view their own profile
    if (req.user.role === UserRole.CUSTOMER && req.user.id !== id) {
      throw new ForbiddenException("You can only view your own profile")
    }
    return this.customerService.findOne(id)
  }

  @Get(":id/history")
  @Roles(UserRole.ADMIN, UserRole.CUSTOMER)
  @ApiOperation({ summary: "Get customer order history (Admin and Customer)" })
  @ApiResponse({ status: 200, description: "Customer history retrieved successfully" })
  @ApiQuery({ name: "page", required: false, type: Number })
  @ApiQuery({ name: "limit", required: false, type: Number })
  async getHistory(
    @Param("id") id: string,
    @Query("page") page: number = 1,
    @Query("limit") limit: number = 10,
    @Request() req
  ) {
    // Customers can only view their own history
    if (req.user.role === UserRole.CUSTOMER && req.user.id !== id) {
      throw new ForbiddenException("You can only view your own history")
    }
    return this.customerService.getOrderHistory(id, page, limit)
  }

  @Get(":id/stats")
  @Roles(UserRole.ADMIN, UserRole.CUSTOMER)
  @ApiOperation({ summary: "Get customer statistics (Admin and Customer)" })
  @ApiResponse({ status: 200, description: "Customer statistics retrieved successfully" })
  async getStats(@Param("id") id: string, @Request() req) {
    // Customers can only view their own stats
    if (req.user.role === UserRole.CUSTOMER && req.user.id !== id) {
      throw new ForbiddenException("You can only view your own statistics")
    }
    return this.customerService.getCustomerStats(id)
  }

  @Get(":id/dashboard")
  @Roles(UserRole.ADMIN, UserRole.CUSTOMER)
  @ApiOperation({ summary: "Get customer dashboard data (Admin and Customer)" })
  @ApiResponse({ status: 200, description: "Customer dashboard data retrieved successfully" })
  async getDashboard(@Param("id") id: string, @Request() req) {
    // Customers can only view their own dashboard
    if (req.user.role === UserRole.CUSTOMER && req.user.id !== id) {
      throw new ForbiddenException("You can only view your own dashboard")
    }
    return this.customerService.getDashboardData(id)
  }

  @Patch(":id")
  @Roles(UserRole.ADMIN, UserRole.CUSTOMER)
  @ApiOperation({ summary: "Update customer by ID (Admin and Customer)" })
  @ApiResponse({ status: 200, description: "Customer updated successfully" })
  async update(
    @Param("id") id: string, 
    @Body() updateCustomerDto: UpdateCustomerDto,
    @Request() req
  ) {
    // Customers can only update their own profile
    if (req.user.role === UserRole.CUSTOMER && req.user.id !== id) {
      throw new ForbiddenException("You can only update your own profile")
    }
    return this.customerService.update(id, updateCustomerDto)
  }

  @Delete(":id")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Delete customer by ID (Admin only)" })
  @ApiResponse({ status: 200, description: "Customer deleted successfully" })
  remove(@Param("id") id: string) {
    return this.customerService.remove(id)
  }

  @Patch(":id/location")
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: "Update customer location (Customer only)" })
  @ApiResponse({ status: 200, description: "Location updated successfully" })
  async updateLocation(
    @Param("id") id: string,
    @Body() location: { latitude: number; longitude: number },
    @Request() req
  ) {
    if (req.user.id !== id) {
      throw new ForbiddenException("You can only update your own location")
    }
    return this.customerService.updateLocation(id, location.latitude, location.longitude)
  }
} 