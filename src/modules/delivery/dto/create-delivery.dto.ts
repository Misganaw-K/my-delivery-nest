import { IsString, IsUUID, IsNumber, IsOptional, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateDeliveryDto {
  @IsUUID()
  @ApiProperty()
  orderId: string;

  @IsUUID()
  @ApiProperty()
  driverId: string;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional()
  driverEarnings?: number;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional()
  isReturnTrip?: boolean;
} 