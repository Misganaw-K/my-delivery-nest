import { Type } from 'class-transformer'
import {
  IsString,
  IsNumber,
  IsEnum,
  IsOptional,
  IsArray,
  ValidateNested,
  IsISO8601,
  IsBoolean,
  ArrayMinSize,
  ArrayMaxSize,
  Min,
  Max,
  IsNotEmpty,
  IsPhoneNumber,
  IsEmail,
  ValidateIf,
  IsDefined,
} from 'class-validator'
import { ItemType } from '../../../common/enums/item-type.enum'
import { TripType } from '../../../common/enums/trip-type.enum'
import { DeliveryType } from '../../../common/enums/delivery-type.enum'
import { PaymentType } from '../../../common/enums/payment-type.enum'
import { RecipientDto } from './recipient.dto'
import { ItemDto } from './item.dto'
import { DestinationDto } from './destination.dto'

export class CreateOrderDto {
  @IsEnum(ItemType)
  itemType: ItemType

  @IsEnum(TripType)
  tripType: TripType

  @IsEnum(PaymentType)
  paymentType: PaymentType

  @IsBoolean()
  @IsOptional()
  isOrderForOthers?: boolean = false;

  @IsString()
  @IsNotEmpty()
  pickupAddress: string

  @IsNumber()
  @Min(-90)
  @Max(90)
  pickupLatitude: number

  @IsNumber()
  @Min(-180)
  @Max(180)
  pickupLongitude: number

  @IsString()
  @IsNotEmpty()
  deliveryAddress?: string

  @IsNumber()
  @Min(-90)
  @Max(90)
  deliveryLatitude: number

  @IsNumber()
  @Min(-180)
  @Max(180)
  deliveryLongitude: number

  @ValidateIf(o => o.isOrderForOthers === true)
  @IsDefined()
  @ValidateNested()
  @Type(() => RecipientDto)
  deliveryRecipient?: RecipientDto

  @ValidateIf(o => o.tripType === TripType.MULTI_DESTINATION)
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @ArrayMinSize(1)
  @ArrayMaxSize(5)
  @Type(() => DestinationDto)
  destinations?: DestinationDto[]

  @IsEnum(DeliveryType)
  deliveryType: DeliveryType

  @ValidateIf(o => o.deliveryType === DeliveryType.SCHEDULED)
  @IsOptional()
  @IsISO8601()
  scheduledDateTime?: string

  @IsString()
  @IsNotEmpty()
  packageDetails: string

  @IsOptional()
  @IsString()
  description?: string

  @IsOptional()
  @IsString()
  customerNotes?: string

  @IsOptional()
  @IsString()
  promoCode?: string

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ItemDto)
  items?: ItemDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => Object)
  deliveryStatuses?: Array<{
    destinationOrder: number;
    status: string;
    deliveredAt?: string;
  }>;
}

export class CreateDriverInitiatedOrderDto extends CreateOrderDto {
  @IsString()
  customerId: string

  @IsBoolean()
  @IsOptional()
  isDriverInitiated: boolean = true

  @IsBoolean()
  @IsOptional()
  isOrderForOthers?: boolean = true;

  @IsString()
  @IsNotEmpty()
  senderName: string;

  @IsPhoneNumber()
  @IsNotEmpty()
  senderPhone: string;

  @IsOptional()
  @IsEmail()
  senderEmail?: string;

  @IsString()
  @IsNotEmpty()
  senderAddress: string;

  @IsString()
  @IsNotEmpty()
  receiverName: string;

  @IsPhoneNumber()
  @IsNotEmpty()
  receiverPhone: string;

  @IsOptional()
  @IsEmail()
  receiverEmail?: string;

  @ValidateIf(o => o.tripType !== TripType.MULTI_DESTINATION)
  @IsNotEmpty()
  @IsString()
  receiverAddress: string;
}
