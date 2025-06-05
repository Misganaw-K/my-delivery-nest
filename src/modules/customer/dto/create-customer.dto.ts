import { IsString, IsEmail, IsOptional, IsPhoneNumber, IsBoolean, IsNumber } from "class-validator"
import { ApiProperty } from "@nestjs/swagger"

export class CreateCustomerDto {
  @ApiProperty({ example: "John Doe" })
  @IsString()
  fullName: string

  @ApiProperty({ example: "john@example.com" })
  @IsEmail()
  @IsOptional()
  email?: string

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