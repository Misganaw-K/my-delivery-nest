import { IsString, IsNumber, IsEnum, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { VehicleType } from '../../../common/enums/vehicle-type.enum';

export class UpdateVehicleDto {
  @ApiProperty({ enum: VehicleType, required: false })
  @IsEnum(VehicleType)
  @IsOptional()
  vehicleType?: VehicleType;

  @ApiProperty({ example: 'Toyota', required: false })
  @IsString()
  @IsOptional()
  brand?: string;

  @ApiProperty({ example: 'Camry', required: false })
  @IsString()
  @IsOptional()
  model?: string;

  @ApiProperty({ example: 2020, required: false })
  @IsNumber()
  @IsOptional()
  year?: number;

  @ApiProperty({ example: 'ABC-123', required: false })
  @IsString()
  @IsOptional()
  licensePlate?: string;

  @ApiProperty({ example: 'Blue', required: false })
  @IsString()
  @IsOptional()
  color?: string;
}
