import { IsString, IsPhoneNumber, IsOptional, IsEmail } from "class-validator"
import { ApiProperty } from "@nestjs/swagger"

export class ReceiverDto {
  @ApiProperty({ example: "John Doe" })
  @IsString()
  fullName: string

  @ApiProperty({ example: "+251911234567" })
  @IsPhoneNumber()
  phoneNumber: string

  @ApiProperty({ example: "john@example.com" })
  @IsEmail()
  @IsOptional()
  email?: string

  @ApiProperty({ example: "Additional notes about the receiver" })
  @IsString()
  @IsOptional()
  notes?: string
} 