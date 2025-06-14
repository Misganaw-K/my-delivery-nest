import { IsString, IsOptional, IsNotEmpty } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CancelOrderDto {
  @ApiPropertyOptional({ 
    description: 'Reason for cancelling the order',
    example: 'Changed my mind about the delivery'
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  cancellationReason?: string;
} 