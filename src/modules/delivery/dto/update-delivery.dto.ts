import { IsString, IsUUID, IsNumber, IsOptional, IsBoolean, IsEnum, IsArray, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DeliveryStatus } from '../../../common/enums/delivery-status.enum';

export class UpdateDeliveryDto {
  @IsOptional()
  @IsEnum(DeliveryStatus)
  @ApiPropertyOptional({ enum: DeliveryStatus })
  status?: DeliveryStatus;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional()
  driverEarnings?: number;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional()
  isReturnTrip?: boolean;

  @IsOptional()
  @IsArray()
  @ApiPropertyOptional()
  destinationProgress?: any[];

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  cancellationReason?: string;
}

export class UpdateDeliveryProgressDto {
    @IsNumber()
    @Min(0)
    destinationIndex: number

    @IsEnum(DeliveryStatus)
    status: DeliveryStatus

    @IsOptional()
    @IsString()
    proof?: string

    @IsOptional()
    @IsString()
    notes?: string
}

export class UpdateDeliveryStatusDto {
    @IsEnum(DeliveryStatus)
    status: DeliveryStatus

    @IsOptional()
    @IsString()
    notes?: string
} 