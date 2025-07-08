import { Controller, Post, Body, Param, Get, Request, UseGuards } from '@nestjs/common';
import { DriverRatingService } from './driver-rating.service';
import { CreateDriverRatingDto } from './dto/create-driver-rating.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';

@Controller('driver-rating')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DriverRatingController {
  constructor(private readonly driverRatingService: DriverRatingService) {}

  @Post(':driverId')
  @Roles(UserRole.CUSTOMER)
  async rateDriver(
    @Param('driverId') driverId: string,
    @Request() req,
    @Body() dto: CreateDriverRatingDto,
  ) {
    return this.driverRatingService.create(driverId, req.user.id, dto);
  }

  @Get('driver/:driverId')
  async getDriverRatings(@Param('driverId') driverId: string) {
    return this.driverRatingService.getDriverRatings(driverId);
  }

  @Get('driver/:driverId/average')
  async getDriverAverageRating(@Param('driverId') driverId: string) {
    return this.driverRatingService.getDriverAverageRating(driverId);
  }
} 