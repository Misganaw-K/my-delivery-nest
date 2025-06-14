import { IsString, IsNotEmpty, IsEmail, IsOptional, IsEnum, IsNumber, IsArray, ValidateNested, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DeliveryType } from '../../../common/enums/delivery-type.enum';
import { TripType } from '../../../common/enums/trip-type.enum';
import { ItemType } from '../../../common/enums/item-type.enum';
import { DestinationDto } from './destination.dto';
import { PaymentType } from '../../../common/enums/payment-type.enum';

export class CreateDriverInitiatedOrderDto {
  @ApiPropertyOptional({ description: 'Customer ID for the order (optional for driver-initiated orders)' })
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiProperty({ enum: PaymentType, description: 'Payment type for the order' })
  @IsEnum(PaymentType)
  paymentType: PaymentType;

  @ApiProperty({ description: 'Whether the order is for someone else' })
  @IsBoolean()
  isOrderForOthers: boolean;

  @ApiProperty({ description: 'Pickup address' })
  @IsString()
  @IsNotEmpty()
  pickupAddress: string;

  @ApiProperty({ description: 'Pickup latitude' })
  @IsNumber()
  pickupLatitude: number;

  @ApiProperty({ description: 'Pickup longitude' })
  @IsNumber()
  pickupLongitude: number;

  @ApiProperty({ description: 'Delivery address' })
  @IsString()
  @IsNotEmpty()
  deliveryAddress: string;

  @ApiProperty({ description: 'Delivery latitude' })
  @IsNumber()
  deliveryLatitude: number;

  @ApiProperty({ description: 'Delivery longitude' })
  @IsNumber()
  deliveryLongitude: number;

  @ApiProperty({ enum: DeliveryType, description: 'Type of delivery' })
  @IsEnum(DeliveryType)
  deliveryType: DeliveryType;

  @ApiProperty({ enum: TripType, description: 'Type of trip' })
  @IsEnum(TripType)
  tripType: TripType;

  @ApiProperty({ enum: ItemType, description: 'Type of item being delivered' })
  @IsEnum(ItemType)
  itemType: ItemType;

  @ApiProperty({ description: 'Details about the package' })
  @IsString()
  @IsNotEmpty()
  packageDetails: string;

  @ApiPropertyOptional({ description: 'Additional description or notes' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Scheduled date and time for delivery' })
  @IsOptional()
  scheduledDateTime?: string;

  @ApiPropertyOptional({ description: 'Promo code for discount' })
  @IsOptional()
  @IsString()
  promoCode?: string;

  @ApiPropertyOptional({ type: [DestinationDto], description: 'Destinations for multi-destination trips' })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DestinationDto)
  destinations?: DestinationDto[];

  // Required fields for driver-initiated orders
  @ApiProperty({ description: 'Sender name' })
  @IsString()
  @IsNotEmpty()
  senderName: string;

  @ApiProperty({ description: 'Sender phone number' })
  @IsString()
  @IsNotEmpty()
  senderPhone: string;

  @ApiPropertyOptional({ description: 'Sender email' })
  @IsOptional()
  @IsEmail()
  senderEmail?: string;

  @ApiProperty({ description: 'Sender address' })
  @IsString()
  @IsNotEmpty()
  senderAddress: string;

  // Receiver fields - required only when isOrderForOthers is true
  @ApiPropertyOptional({ description: 'Receiver name (required when isOrderForOthers is true)' })
  @IsOptional()
  @IsString()
  receiverName?: string;

  @ApiPropertyOptional({ description: 'Receiver phone number (required when isOrderForOthers is true)' })
  @IsOptional()
  @IsString()
  receiverPhone?: string;

  @ApiPropertyOptional({ description: 'Receiver email (required when isOrderForOthers is true)' })
  @IsOptional()
  @IsEmail()
  receiverEmail?: string;

  @ApiPropertyOptional({ description: 'Receiver address (required when isOrderForOthers is true)' })
  @IsOptional()
  @IsString()
  receiverAddress?: string;
} 