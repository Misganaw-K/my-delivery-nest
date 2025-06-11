import { IsString, IsEmail, IsPhoneNumber, IsOptional, IsDateString, ValidateNested, IsNumber, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { CreateVehicleDto } from '../../vehicle/dto/create-vehicle.dto';
import { Type } from 'class-transformer';

export class EmergencyContactDto {
  @ApiProperty({ example: 'Jane Doe' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'Spouse' })
  @IsString()
  relationship: string;

  @ApiProperty({ example: '+14155552671' })
  @IsPhoneNumber()
  phoneNumber: string;
}

export class CreateDriverDto {
  @ApiProperty({ example: 'John' })
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  @IsString()
  lastName: string;

  @ApiProperty({ example: 'john@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: '+14155552671' })
  @IsPhoneNumber()
  phoneNumber: string;

  @ApiProperty({ example: '1990-01-01' })
  @IsDateString()
  dateOfBirth: string;

  @ApiProperty({ example: '123 Main St, City' })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({ example: 37.7749 })
  @IsNumber()
  @IsOptional()
  latitude?: number;

  @ApiProperty({ example: -122.4194 })
  @IsNumber()
  @IsOptional()
  longitude?: number;

  @ApiProperty({ example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty()
  @IsOptional()
  photoPath?: string;

  @ApiProperty({ type: EmergencyContactDto })
  @ValidateNested()
  @Type(() => EmergencyContactDto)
  emergencyContact: EmergencyContactDto;
} 