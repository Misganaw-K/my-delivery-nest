import { IsString, IsNumber, IsEnum, IsOptional, IsUrl } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

enum VehicleType {
  // MOTOR ='MOTOR',
  // BIKE = 'BIKE',
  SEDAN = 'SEDAN',
  SUV = 'SUV',
  VAN = 'VAN',
  TRUCK = 'TRUCK',
}

export class CreateVehicleDto {
  @ApiProperty({ example: 'car' })
  @IsEnum(VehicleType)
  vehicleType: VehicleType;

  @ApiProperty({ example: 'Toyota' })
  @IsString()
  brand: string;

  @ApiProperty({ example: 'Camry' })
  @IsString()
  model: string;

  @ApiProperty({ example: 2020 })
  @IsNumber()
  year: number;

  @ApiProperty({ example: 'ABC-123' })
  @IsString()
  licensePlate: string;

  @ApiProperty({ example: 'Blue' })
  @IsString()
  color: string;

  @ApiProperty({ example: 'vehicle-image-url.jpg', required: false })
  @IsUrl()
  @IsOptional()
  vehicleImage?: string;

  @ApiProperty({ example: 'registration-doc-url.pdf', required: false })
  @IsUrl()
  @IsOptional()
  registrationDocument?: string;

  @ApiProperty({ example: 'insurance-doc-url.pdf', required: false })
  @IsUrl()
  @IsOptional()
  insuranceDocument?: string;

  @IsOptional()
  documents?: {
    registrationDocument?: string;
    insuranceDocument?: string;
    vehiclePhotos?: string[];
  };
}
