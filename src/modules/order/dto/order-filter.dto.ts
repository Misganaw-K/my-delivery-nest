import { IsOptional, IsEnum, IsDateString, IsNumber, Min } from "class-validator"
import { Type } from "class-transformer"
import { ApiProperty } from "@nestjs/swagger"
import { OrderStatus } from "../../../common/enums/order-status.enum"
import { DeliveryType } from "../../../common/enums/delivery-type.enum"

export class OrderFilterDto {
  @ApiProperty({ enum: OrderStatus, required: false })
  @IsEnum(OrderStatus)
  @IsOptional()
  status?: OrderStatus

  @ApiProperty({ enum: DeliveryType, required: false })
  @IsEnum(DeliveryType)
  @IsOptional()
  deliveryType?: DeliveryType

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
