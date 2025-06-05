import { IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { CreateVehicleDto } from './create-vehicle.dto';

export class AdminCreateVehicleDto extends CreateVehicleDto {
  @ApiProperty({ example: 'uuid', description: 'Driver ID (required for admin vehicle registration)' })
  @IsUUID()
  driverId: string;
} 