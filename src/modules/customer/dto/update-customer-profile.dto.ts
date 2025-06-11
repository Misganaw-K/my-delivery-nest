import { IsString, IsEmail, IsOptional, IsPhoneNumber, IsEnum, IsDate } from "class-validator"
import { ApiProperty } from "@nestjs/swagger"
import { Gender } from "../../../common/enums/gender.enum"
import { Transform } from "class-transformer"

export class UpdateCustomerProfileDto {
  @ApiProperty({ example: "John Doe" })
  @IsString()
  @IsOptional()
  fullName?: string

  @ApiProperty({ example: "john@example.com" })
  @IsEmail()
  @IsOptional()
  email?: string

  @ApiProperty({ enum: Gender, example: Gender.MALE })
  @IsEnum(Gender)
  @IsOptional()
  gender?: Gender

  @ApiProperty({ example: "1990-01-01" })
  @Transform(({ value }) => new Date(value))
  @IsDate()
  @IsOptional()
  dateOfBirth?: Date

  @ApiProperty({ example: "+1234567890" })
  @IsPhoneNumber()
  @IsOptional()
  phoneNumber?: string

  @ApiProperty({ example: "123 Main St" })
  @IsString()
  @IsOptional()
  address?: string

  @ApiProperty({ type: 'string', format: 'binary' })
  @IsOptional()
  profileImage?: any
} 