import { IsString, IsEmail, IsOptional, IsPhoneNumber, IsBoolean, IsNumber, IsEnum, IsDate } from "class-validator"
import { ApiProperty } from "@nestjs/swagger"
import { Gender } from "../../../common/enums/gender.enum"
import { Transform } from "class-transformer"

export class CreateCustomerDto {
  @ApiProperty({ example: "John Doe" })
  @IsString()
  fullName: string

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
  phoneNumber: string

  @ApiProperty({ example: "123 Main St" })
  @IsString()
  @IsOptional()
  address?: string

  @ApiProperty({ example: true })
  @IsBoolean()
  @IsOptional()
  isPhoneVerified?: boolean

  @ApiProperty({ example: true })
  @IsBoolean()
  @IsOptional()
  isProfileComplete?: boolean

  @ApiProperty({ example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean

  @ApiProperty({ example: "profile.jpg" })
  @IsString()
  @IsOptional()
  profileImage?: string

  @ApiProperty({ example: 40.7128 })
  @IsNumber()
  @IsOptional()
  latitude?: number

  @ApiProperty({ example: -74.0060 })
  @IsNumber()
  @IsOptional()
  longitude?: number
} 