import { IsNotEmpty, IsPhoneNumber, IsString, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class VerifyCustomerOtpDto {
  @ApiProperty({ example: "+251911234567" })
  @IsPhoneNumber()
  @IsNotEmpty()
  phoneNumber: string;

  @ApiProperty({ example: "123456" })
  @IsString()
  @Length(6, 6)
  @IsNotEmpty()
  otp: string;
} 