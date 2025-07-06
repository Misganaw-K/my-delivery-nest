import { Controller, Get, Post, Body, Patch, HttpCode, HttpStatus, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { SettingService } from './setting.service';
import { CreateSettingDto } from './dto/create-setting.dto';
import { UpdateSettingDto } from './dto/update-setting.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('Settings')
@Controller('pricing')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class SettingController {
  constructor(private readonly settingService: SettingService) {}

  @Get('all')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Retrieve delivery settings' })
  @ApiResponse({ status: 200, description: 'Returned delivery settings.' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getSettings(@Query() paginationDto: PaginationDto) {
    // If a single record is expected, retrieve it directly
    const settings = await this.settingService.getSettings();
    return { data: [settings], total: 1 };
  }

  @Post('add')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Create or update delivery settings' })
  @ApiResponse({ status: 200, description: 'Delivery settings have been successfully created or updated.' })
  @ApiResponse({ status: 400, description: 'Invalid input.' })
  @ApiBody({ type: CreateSettingDto })
  async createOrUpdateSettings(@Body() createSettingDto: CreateSettingDto) {
    return this.settingService.updateSettings(createSettingDto);
  }

  @Patch()
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update delivery settings' })
  @ApiResponse({ status: 200, description: 'Delivery settings have been successfully updated.' })
  @ApiResponse({ status: 400, description: 'Invalid input.' })
  @ApiBody({ type: UpdateSettingDto })
  async updateSettings(@Body() updateSettingDto: UpdateSettingDto) {
    return this.settingService.updateSettings(updateSettingDto);
  }
} 