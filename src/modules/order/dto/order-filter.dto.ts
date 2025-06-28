import { IsOptional, IsEnum, IsDateString, IsNumber, Min, IsString } from "class-validator"
import { Type } from "class-transformer"
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger"
import { OrderStatus } from "../../../common/enums/order-status.enum"
import { DeliveryType } from "../../../common/enums/delivery-type.enum"
import { TripType } from "../../../common/enums/trip-type.enum"
import { PaymentType } from "../../../common/enums/payment-type.enum"
import { PaginationDto } from "../../../common/dto/pagination.dto"

export class OrderFilterDto extends PaginationDto {
  @ApiPropertyOptional({ enum: OrderStatus, description: 'Filter orders by status' })
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus

  @ApiPropertyOptional({ enum: DeliveryType, description: 'Filter orders by delivery type' })
  @IsOptional()
  @IsEnum(DeliveryType)
  deliveryType?: DeliveryType

  @ApiPropertyOptional({ enum: TripType, description: 'Filter orders by trip type' })
  @IsOptional()
  @IsEnum(TripType)
  tripType?: TripType

  @ApiPropertyOptional({ enum: PaymentType, description: 'Filter orders by payment type' })
  @IsOptional()
  @IsEnum(PaymentType)
  paymentType?: PaymentType

  @ApiPropertyOptional({ 
    enum: ['driver-initiated', 'customer-initiated'], 
    description: 'Filter orders by order type' 
  })
  @IsOptional()
  @IsString()
  orderType?: string

  @ApiPropertyOptional({ description: 'Filter orders by driver ID' })
  @IsOptional()
  @IsString()
  driverId?: string

  @ApiPropertyOptional({ description: 'Filter orders by customer ID' })
  @IsOptional()
  @IsString()
  customerId?: string

  @ApiPropertyOptional({ description: 'Filter orders by a search term (e.g., address, receiver name)' })
  @IsOptional()
  @IsString()
  search?: string

  @ApiProperty({ example: "2024-01-01", required: false })
  @IsDateString()
  @IsOptional()
  startDate?: string

  @ApiProperty({ example: "2024-01-31", required: false })
  @IsDateString()
  @IsOptional()
  endDate?: string

  @ApiProperty({ example: 1, required: false })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @IsOptional()
  page?: number = 1

  @ApiProperty({ example: 10, required: false })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @IsOptional()
  limit?: number = 10
}
