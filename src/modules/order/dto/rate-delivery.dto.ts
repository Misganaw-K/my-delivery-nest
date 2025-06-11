import { IsNumber, IsString, IsOptional, Min, Max } from 'class-validator'

export class RateDeliveryDto {
    @IsNumber()
    @Min(1)
    @Max(5)
    rating: number

    @IsOptional()
    @IsString()
    feedback?: string
} 