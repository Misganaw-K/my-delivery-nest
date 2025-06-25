import { IsString, IsNotEmpty, IsEnum, IsNumber, IsOptional } from 'class-validator';
import { ItemType } from '../../../common/enums/item-type.enum';
import { TripType } from '../../../common/enums/trip-type.enum';
import { DeliveryType } from '../../../common/enums/delivery-type.enum';
import { PaymentType } from '../../../common/enums/payment-type.enum';

export class CreateSelfOrderDto {
  @IsEnum(ItemType)
  itemType: ItemType;

  @IsEnum(TripType)
  tripType: TripType;

  @IsEnum(PaymentType)
  paymentType: PaymentType;

  @IsString()
  @IsNotEmpty()
  pickupAddress: string;

  @IsNumber()
  pickupLatitude: number;

  @IsNumber()
  pickupLongitude: number;

  @IsString()
  @IsNotEmpty()
  deliveryAddress: string;

  @IsNumber()
  deliveryLatitude: number;

  @IsNumber()
  deliveryLongitude: number;

  @IsEnum(DeliveryType)
  deliveryType: DeliveryType;

  @IsOptional()
  scheduledDateTime?: string;

  @IsString()
  @IsNotEmpty()
  packageDetails: string;

  @IsOptional()
  @IsString()
  itemImage?: string;

  @IsNumber()
  itemSize: number;

  @IsString()
  @IsNotEmpty()
  itemSizeUnit: string;

  @IsOptional()
  @IsNumber()
  distance?: number;
} 