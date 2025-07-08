import { IsString, IsEmail, IsPhoneNumber, IsOptional, IsDateString, IsBoolean, ValidateNested, IsLatitude, IsLongitude } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateDriverDto {

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  fullName?: string;

  @IsOptional()
  @IsEmail()
  @ApiPropertyOptional()
  email?: string;

  @IsOptional()
  @IsPhoneNumber()
  @ApiPropertyOptional()
  phoneNumber?: string;

  @IsOptional()
  @IsDateString()
  @ApiPropertyOptional()
  dateOfBirth?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  address?: string;

  @IsOptional()
  @IsLatitude()
  @ApiPropertyOptional()
  latitude?: number;

  @IsOptional()
  @IsLongitude()
  @ApiPropertyOptional()
  longitude?: number;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  driverPhoto?: string;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional()
  isProfileComplete?: boolean;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  emergencyContactName?: string;

  @IsOptional()
  @IsPhoneNumber()
  @ApiPropertyOptional()
  emergencyContactPhoneNumber?: string;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional()
  isOnline?: boolean;

  @IsOptional()
  @ApiPropertyOptional()
  balance?: number;
} 