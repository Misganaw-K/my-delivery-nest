import { IsNumber, IsOptional, IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateSettingDto {
  @ApiProperty({ example: 10.00, description: 'Base fee for delivery' })
  @IsNumber()
  @IsNotEmpty()
  baseFee: number;

  @ApiProperty({ example: 1.50, description: 'Rate per kilometer' })
  @IsNumber()
  @IsNotEmpty()
  perKilometerRate: number;

  @ApiProperty({ example: 0.50, description: 'Extended distance rate after a certain zone' })
  @IsNumber()
  @IsNotEmpty()
  extendedDistanceRate: number;

  @ApiProperty({ example: 5, description: 'Zone up to (in km)', required: false })
  @IsOptional()
  @IsNumber()
  zoneUpTo?: number;

  @ApiProperty({ example: 10, description: 'Zone beyond (in km)', required: false })
  @IsOptional()
  @IsNumber()
  zoneBeyond?: number;

  @ApiProperty({ example: 2.00, description: 'Service fee applied to all orders' })
  @IsNumber()
  @IsNotEmpty()
  serviceFee: number;

  @ApiProperty({ example: 30, description: 'Percentage for priority delivery' })
  @IsNumber()
  @IsNotEmpty()
  priorityDeliveryPercentage: number;

  @ApiProperty({ example: 5.00, description: 'Fee for heavy packages (over 5kg)' })
  @IsNumber()
  @IsNotEmpty()
  heavyPackageFee: number;
} 