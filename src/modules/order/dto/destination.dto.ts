import { IsString, IsNotEmpty, IsNumber, IsOptional, ValidateNested, IsArray } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ItemDto } from './item.dto';

export class RecipientDto {
  @ApiProperty({ example: 'John Doe', description: 'Full name of the recipient' })
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @ApiProperty({ example: '+1234567890', description: 'Phone number of the recipient' })
  @IsString()
  @IsNotEmpty()
  phoneNumber: string;

  @ApiPropertyOptional({ example: 'john@example.com', description: 'Email of the recipient' })
  @IsOptional()
  @IsString()
  email?: string;
}

export class DestinationItemDto {
  @ApiProperty({ example: 'Passport', description: 'Name of the item' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: 'Original passport', description: 'Description of the item' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: '1234', description: '4-digit code for item delivery confirmation' })
  @IsString()
  @IsNotEmpty()
  itemCode: string;

  @ApiPropertyOptional({ type: [String], format: 'binary', description: 'Photos of the item' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photos?: string[];
}

export class DestinationDto {
  @ApiProperty({ example: '123 Main St, City A', description: 'Address of the destination' })
  @IsString()
  @IsNotEmpty()
  address: string;

  @ApiProperty({ example: 34.0522, description: 'Latitude of the destination' })
  @IsNumber()
  latitude: number;

  @ApiProperty({ example: -118.2437, description: 'Longitude of the destination' })
  @IsNumber()
  longitude: number;

  @ApiPropertyOptional({ example: 'Leave at front door', description: 'Delivery instructions' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'Recipient full name', description: 'Full name of the recipient' })
  @IsString()
  @IsNotEmpty()
  recipientFullName: string;

  @ApiProperty({ example: '+1234567890', description: 'Phone number of the recipient' })
  @IsString()
  @IsNotEmpty()
  recipientPhoneNumber: string;

  @ApiProperty({ example: 'PENDING', description: 'Delivery status for this destination' })
  @IsString()
  @IsNotEmpty()
  status: string;

  @ApiProperty({ example: '1234', description: '4-digit code for item delivery confirmation' })
  @IsString()
  @IsNotEmpty()
  itemCode: string;

  @ApiPropertyOptional({ type: [DestinationItemDto], description: 'Items for this destination' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DestinationItemDto)
  items?: DestinationItemDto[];
} 