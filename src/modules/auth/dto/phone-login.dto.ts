import { IsNotEmpty, IsPhoneNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class PhoneLoginDto {
  @ApiProperty({ example: "+251911234567" })
  @IsPhoneNumber()
  @IsNotEmpty()
  phoneNumber: string;
}
