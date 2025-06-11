import { IsString, IsEmail, IsPhoneNumber, IsOptional, IsDateString, IsBoolean, ValidateNested, IsLatitude, IsLongitude } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EmergencyContactDto } from './create-driver.dto';
import { Type } from 'class-transformer';

export class UpdateDriverDto {
  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  firstName?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  lastName?: string;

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
  photoPath?: string;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional()
  isProfileComplete?: boolean;

  @IsOptional()
  @ApiPropertyOptional({ type: 'object' })
  emergencyContact?: {
    name: string;
    relationship: string;
    phoneNumber: string;
  };
} 