import { IsString, IsDateString, IsBoolean } from 'class-validator';

export class AssignVehicleDto {
  @IsString()
  driverId: string;

  @IsDateString()
  startDate: string;

  @IsDateString()
  endDate: string;

  @IsBoolean()
  isPrimaryVehicle: boolean;
} 