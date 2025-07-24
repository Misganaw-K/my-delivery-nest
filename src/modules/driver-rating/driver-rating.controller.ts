import { Controller, Post, Body, Param, Get, Request, UseGuards, Query, Put, Delete } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiParam } from '@nestjs/swagger';
import { DriverRatingService } from './driver-rating.service';
import { CreateDriverRatingDto } from './dto/create-driver-rating.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';

@ApiTags('Driver Rating')
@Controller('driver-rating')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class DriverRatingController {
  constructor(private readonly driverRatingService: DriverRatingService) {}

  @Post(':driverId')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Rate a driver for a completed order (Customer only)' })
  @ApiResponse({ status: 201, description: 'Driver rated successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - order not completed or already rated' })
  @ApiResponse({ status: 404, description: 'Driver or order not found' })
  @ApiParam({ name: 'driverId', description: 'Driver ID to rate' })
  async rateDriver(
    @Param('driverId') driverId: string,
    @Request() req,
    @Body() dto: CreateDriverRatingDto,
  ) {
    return this.driverRatingService.create(driverId, req.user.id, dto);
  }

  @Get('driver/:driverId')
  @ApiOperation({ summary: 'Get all ratings for a specific driver' })
  @ApiResponse({ status: 200, description: 'Driver ratings retrieved successfully' })
  @ApiParam({ name: 'driverId', description: 'Driver ID to get ratings for' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of ratings per page' })
  async getDriverRatings(
    @Param('driverId') driverId: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10'
  ) {
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    return this.driverRatingService.getDriverRatings(driverId, pageNum, limitNum);
  }

  @Get('driver/:driverId/average')
  @ApiOperation({ summary: 'Get average rating for a specific driver' })
  @ApiResponse({ status: 200, description: 'Driver average rating retrieved successfully' })
  @ApiParam({ name: 'driverId', description: 'Driver ID to get average rating for' })
  async getDriverAverageRating(@Param('driverId') driverId: string) {
    return this.driverRatingService.getDriverAverageRating(driverId);
  }

  @Get('customer/my-ratings')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Get all ratings given by the current customer' })
  @ApiResponse({ status: 200, description: 'Customer ratings retrieved successfully' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of ratings per page' })
  async getCustomerRatings(
    @Request() req,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10'
  ) {
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    return this.driverRatingService.getCustomerRatings(req.user.id, pageNum, limitNum);
  }

  @Get('order/:orderId')
  @ApiOperation({ summary: 'Get rating for a specific order' })
  @ApiResponse({ status: 200, description: 'Order rating retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Rating not found for this order' })
  @ApiParam({ name: 'orderId', description: 'Order ID to get rating for' })
  async getOrderRating(@Param('orderId') orderId: string) {
    return this.driverRatingService.getOrderRating(orderId);
  }

  @Put(':ratingId')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Update a driver rating (Customer only)' })
  @ApiResponse({ status: 200, description: 'Rating updated successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - can only update your own ratings' })
  @ApiResponse({ status: 404, description: 'Rating not found' })
  @ApiParam({ name: 'ratingId', description: 'Rating ID to update' })
  async updateRating(
    @Param('ratingId') ratingId: string,
    @Request() req,
    @Body() dto: CreateDriverRatingDto,
  ) {
    return this.driverRatingService.updateRating(ratingId, req.user.id, dto);
  }

  @Delete(':ratingId')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Delete a driver rating (Customer only)' })
  @ApiResponse({ status: 200, description: 'Rating deleted successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - can only delete your own ratings' })
  @ApiResponse({ status: 404, description: 'Rating not found' })
  @ApiParam({ name: 'ratingId', description: 'Rating ID to delete' })
  async deleteRating(
    @Param('ratingId') ratingId: string,
    @Request() req,
  ) {
    return this.driverRatingService.deleteRating(ratingId, req.user.id);
  }

  @Get('statistics/driver/:driverId')
  @ApiOperation({ summary: 'Get detailed rating statistics for a driver' })
  @ApiResponse({ status: 200, description: 'Driver rating statistics retrieved successfully' })
  @ApiParam({ name: 'driverId', description: 'Driver ID to get statistics for' })
  async getDriverRatingStatistics(@Param('driverId') driverId: string) {
    return this.driverRatingService.getDriverRatingStatistics(driverId);
  }

  @Get('all')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get all driver ratings (Admin only)' })
  @ApiResponse({ status: 200, description: 'All ratings retrieved successfully' })
  @ApiQuery({ name: 'driverId', required: false, type: String, description: 'Filter by driver ID' })
  @ApiQuery({ name: 'customerId', required: false, type: String, description: 'Filter by customer ID' })
  @ApiQuery({ name: 'minRating', required: false, type: Number, description: 'Filter by minimum rating' })
  @ApiQuery({ name: 'maxRating', required: false, type: Number, description: 'Filter by maximum rating' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of ratings per page' })
  async getAllRatings(
    @Query('driverId') driverId?: string,
    @Query('customerId') customerId?: string,
    @Query('minRating') minRating?: string,
    @Query('maxRating') maxRating?: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10'
  ) {
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    const minRatingNum = minRating ? parseInt(minRating, 10) : undefined;
    const maxRatingNum = maxRating ? parseInt(maxRating, 10) : undefined;
    
    return this.driverRatingService.getAllRatings({
      driverId,
      customerId,
      minRating: minRatingNum,
      maxRating: maxRatingNum,
      page: pageNum,
      limit: limitNum
    });
  }
} 