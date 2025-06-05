import { IsString, IsEmail, IsPhoneNumber, IsOptional, IsNumber, IsBoolean, ValidateNested } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { CreateVehicleDto } from '../../vehicle/dto/create-vehicle.dto';
import { Type } from 'class-transformer';

export class CreateDriverDto {
  @ApiProperty({ example: 'John Doe' })
  @IsString()
  fullName: string;

  @ApiProperty({ example: 'john@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: '+251911234567' })
  @IsPhoneNumber()
  phoneNumber: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  password: string;

  @ApiProperty({ example: 'Addis Ababa, Ethiopia' })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({ example: 8.9806 })
  @IsNumber()
  @IsOptional()
  latitude?: number;

  @ApiProperty({ example: 38.7578 })
  @IsNumber()
  @IsOptional()
  longitude?: number;

  @ApiProperty({ example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({ type: () => CreateVehicleDto })
  @ValidateNested()
  @Type(() => CreateVehicleDto)
  vehicle: CreateVehicleDto;
} 