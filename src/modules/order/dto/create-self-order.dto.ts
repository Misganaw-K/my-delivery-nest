import { IsString, IsNotEmpty, IsEnum, IsNumber, IsOptional, IsArray, ValidateNested, ArrayMinSize, ArrayMaxSize, ValidateIf } from 'class-validator';
import { Type } from 'class-transformer';
import { ItemType } from '../../../common/enums/item-type.enum';
import { TripType } from '../../../common/enums/trip-type.enum';
import { DeliveryType } from '../../../common/enums/delivery-type.enum';
import { PaymentType } from '../../../common/enums/payment-type.enum';
import { DestinationDto } from './destination.dto';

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

  @ValidateIf(o => o.tripType === TripType.MULTI_DESTINATION)
  @IsArray()
  @ValidateNested({ each: true })
  @ArrayMinSize(1)
  @ArrayMaxSize(5)
  @Type(() => DestinationDto)
  destinations?: DestinationDto[];
} 