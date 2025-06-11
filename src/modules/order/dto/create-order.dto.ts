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
} from 'class-validator'
import { ItemType } from '../../../common/enums/item-type.enum'
import { TripType } from '../../../common/enums/trip-type.enum'
import { DeliveryType } from '../../../common/enums/delivery-type.enum'
import { RecipientDto } from './recipient.dto'
import { Destination } from '../../../common/interfaces/recipient.interface'

export class DestinationDto implements Omit<Destination, 'recipient'> {
  @IsString()
  address: string

  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number

  @IsNumber()
  @Min(0)
  order: number

  @IsOptional()
  @ValidateNested()
  @Type(() => RecipientDto)
  recipient?: RecipientDto
}

export class CreateOrderDto {
  @IsEnum(ItemType)
  itemType: ItemType

  @IsEnum(TripType)
  tripType: TripType

  @IsString()
  pickupAddress: string

  @IsNumber()
  @Min(-90)
  @Max(90)
  pickupLatitude: number

  @IsNumber()
  @Min(-180)
  @Max(180)
  pickupLongitude: number

  @IsOptional()
  @ValidateNested()
  @Type(() => RecipientDto)
  pickupRecipient?: RecipientDto

  @IsString()
  deliveryAddress: string

  @IsNumber()
  @Min(-90)
  @Max(90)
  deliveryLatitude: number

  @IsNumber()
  @Min(-180)
  @Max(180)
  deliveryLongitude: number

  @IsOptional()
  @ValidateNested()
  @Type(() => RecipientDto)
  deliveryRecipient?: RecipientDto

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @ArrayMinSize(0)
  @ArrayMaxSize(5) // Maximum 5 additional destinations
  @Type(() => DestinationDto)
  additionalDestinations?: DestinationDto[]

  @IsEnum(DeliveryType)
  deliveryType: DeliveryType

  @IsOptional()
  @IsISO8601()
  scheduledDateTime?: string

  @IsOptional()
  @IsString()
  description?: string

  @IsOptional()
  @IsString()
  customerNotes?: string

  @IsOptional()
  @IsString()
  promoCode?: string
}

export class CreateDriverInitiatedOrderDto extends CreateOrderDto {
  @IsString()
  customerId: string

  @IsBoolean()
  isDriverInitiated: boolean = true
}
