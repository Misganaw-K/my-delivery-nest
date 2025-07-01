import { Controller, Get, Patch, Param, Delete, Body, Request, UseGuards, Query, ParseIntPipe, ForbiddenException, UploadedFile, UseInterceptors, Post } from "@nestjs/common"
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiConsumes } from "@nestjs/swagger"
import { CustomerService } from "./customer.service"
import { UpdateCustomerDto } from "./dto/update-customer.dto"
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard"
import { RolesGuard } from "../../common/guards/roles.guard"
import { Roles } from "../../common/decorators/roles.decorator"
import { UserRole } from "../../common/enums/user-role.enum"
import { CreateSavedAddressDto } from './dto/create-saved-address.dto';
import { UpdateSavedAddressDto } from './dto/update-saved-address.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';


@ApiTags("Customer Management")
@Controller("customers")
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  @Get('profile')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: "Get current customer's profile" })
  @ApiResponse({ status: 200, description: "Profile retrieved successfully" })
  async getProfile(@Request() req) {
    return this.customerService.findOne(req.user.id);
  }
  
  @Get('all')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Get all customers (Admin only)" })
  @ApiResponse({ status: 200, description: "Customers retrieved successfully" })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string
  ) {
    const pageNum = page && !isNaN(Number(page)) && page !== '' ? Number(page) : 1;
    const limitNum = limit && !isNaN(Number(limit)) && limit !== '' ? Number(limit) : 10;
    return this.customerService.findAll(pageNum, limitNum);
  }

  @Get(":id")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Get customer by ID (Admin only)" })
  @ApiResponse({ status: 200, description: "Customer retrieved successfully" })
  async findOne(@Param("id") id: string, @Request() req) {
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
    @Request() req,
    @Query("page") page?: string,
    @Query("limit") limit?: string
  ) {
    const pageNum = page && !isNaN(Number(page)) && page !== '' ? Number(page) : 1;
    const limitNum = limit && !isNaN(Number(limit)) && limit !== '' ? Number(limit) : 10;
    if (req.user.role === UserRole.CUSTOMER && req.user.id !== id) {
      throw new ForbiddenException("You can only view your own history")
    }
    return this.customerService.getOrderHistory(id, pageNum, limitNum)
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Update customer by ID (Admin and Customer)' })
  @ApiResponse({ status: 200, description: 'Customer updated successfully' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('profileImage', {
    storage: diskStorage({
      destination: './uploads/profiles',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
      },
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
  async update(
    @Param('id') id: string,
    @Body() updateCustomerDto: UpdateCustomerDto,
    @Request() req: any,
    @UploadedFile() file?: Express.Multer.File
  ) {
    if (req.user.role === UserRole.CUSTOMER && req.user.id !== id) {
      throw new ForbiddenException('You can only update your own profile');
    }
    if (file) {
      updateCustomerDto.profileImage = `/uploads/profiles/${file.filename}`;
    }
    return this.customerService.update(id, updateCustomerDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete customer by ID (Admin only)' })
  @ApiResponse({ status: 200, description: 'Customer deleted successfully' })
  async remove(@Param('id') id: string) {
    return this.customerService.remove(id);
  }

  @Post('saved-address')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Add a saved address for the current customer' })
  async addSavedAddress(@Request() req, @Body() dto: CreateSavedAddressDto) {
    return this.customerService.createSavedAddress(req.user.id, dto);
  }

  @Get('saved-addresses')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Get all saved addresses for the current customer' })
  async getSavedAddresses(@Request() req) {
    return this.customerService.getSavedAddresses(req.user.id);
  }

  @Patch('saved-address/:id')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Update a saved address for the current customer' })
  async updateSavedAddress(@Request() req, @Param('id') id: string, @Body() dto: UpdateSavedAddressDto) {
    return this.customerService.updateSavedAddress(req.user.id, id, dto);
  }

  @Delete('saved-address/:id')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Delete a saved address for the current customer' })
  async deleteSavedAddress(@Request() req, @Param('id') id: string) {
    return this.customerService.deleteSavedAddress(req.user.id, id);
  }
} 