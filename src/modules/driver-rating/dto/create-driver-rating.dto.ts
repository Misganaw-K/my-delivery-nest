import { IsInt, Min, Max, IsOptional, IsString, IsNotEmpty, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateDriverRatingDto {
  @ApiProperty({ 
    description: 'Rating value (1-5 stars)', 
    minimum: 1, 
    maximum: 5, 
    example: 5 
  })
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @ApiPropertyOptional({ 
    description: 'Optional feedback or comment about the driver', 
    example: 'Great service, very professional and on time!' 
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  feedback?: string;

  @ApiProperty({ 
    description: 'Order ID that was delivered by the driver', 
    example: '123e4567-e89b-12d3-a456-426614174000' 
  })
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  orderId: string;
} 