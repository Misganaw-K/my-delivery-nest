import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentType } from '../../../common/enums/payment-type.enum';

export class UpdatePaymentTypeDto {
  @ApiProperty({ enum: PaymentType, description: 'Payment type for the order' })
  @IsEnum(PaymentType)
  paymentType: PaymentType;

  @ApiPropertyOptional({ description: 'Additional payment details or reference' })
  @IsOptional()
  @IsString()
  paymentReference?: string;

  @ApiPropertyOptional({ description: 'Payment transaction ID' })
  @IsOptional()
  @IsString()
  transactionId?: string;

  @ApiPropertyOptional({ description: 'Payment notes or instructions' })
  @IsOptional()
  @IsString()
  paymentNotes?: string;
} 