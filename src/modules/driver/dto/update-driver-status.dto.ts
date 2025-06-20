import { IsBoolean, IsOptional, IsLatitude, IsLongitude } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateOnlineStatusDto {
  @ApiProperty({ description: 'Whether the driver is going online or offline' })
  @IsBoolean()
  isOnline: boolean;
}

export class UpdateAvailabilityStatusDto {
  @ApiProperty({ description: 'Whether the driver is available for orders' })
  @IsBoolean()
  isAvailable: boolean;
}

export class UpdateLocationAndAvailabilityDto {
  @ApiProperty({ description: 'Driver latitude' })
  @IsLatitude()
  latitude: number;

  @ApiProperty({ description: 'Driver longitude' })
  @IsLongitude()
  longitude: number;

  @ApiPropertyOptional({ description: 'Whether the driver is available for orders' })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}

export class FindNearbyDriversDto {
  @ApiProperty({ description: 'Customer latitude' })
  @IsLatitude()
  latitude: number;

  @ApiProperty({ description: 'Customer longitude' })
  @IsLongitude()
  longitude: number;

  @ApiPropertyOptional({ description: 'Search radius in kilometers', default: 1 })
  @IsOptional()
  radius?: number = 1;

  @ApiPropertyOptional({ description: 'Maximum number of drivers to return', default: 10 })
  @IsOptional()
  limit?: number = 10;
} 