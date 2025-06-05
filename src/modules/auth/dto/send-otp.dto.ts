import { IsString, IsPhoneNumber } from "class-validator"
import { ApiProperty } from "@nestjs/swagger"

export class SendOtpDto {
  @ApiProperty({ example: "+1234567890" })
  @IsString()
  @IsPhoneNumber()
  phoneNumber: string
}
