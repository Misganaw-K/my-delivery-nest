import { IsString, IsNumber, IsOptional, IsEnum, IsDate } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { DeliveryType } from '../../../common/enums/delivery-type.enum';

export class CreateOrderDto {
  @ApiProperty({ example: "123 Main St" })
  @IsString()
  pickupAddress: string;

  @ApiProperty({ example: 40.7128 })
  @IsNumber()
  pickupLatitude: number;

  @ApiProperty({ example: -74.006 })
  @IsNumber()
  pickupLongitude: number;

  @ApiProperty({ example: "456 Park Ave" })
  @IsString()
  deliveryAddress: string;

  @ApiProperty({ example: 40.7589 })
  @IsNumber()
  deliveryLatitude: number;

  @ApiProperty({ example: -73.9851 })
  @IsNumber()
  deliveryLongitude: number;

  @ApiProperty({ enum: DeliveryType, example: DeliveryType.STANDARD })
  @IsEnum(DeliveryType)
  @IsOptional()
  deliveryType?: DeliveryType;

  @ApiProperty({ example: "2024-03-20T15:00:00Z" })
  @IsDate()
  @IsOptional()
  scheduledDateTime?: Date;

  @ApiProperty({ example: "Fragile items, handle with care" })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: "Please ring doorbell twice" })
  @IsString()
  @IsOptional()
  customerNotes?: string;

  @ApiProperty({ example: "PROMO123" })
  @IsString()
  @IsOptional()
  promoCode?: string;
}
