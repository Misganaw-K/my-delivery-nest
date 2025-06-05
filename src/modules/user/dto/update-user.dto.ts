import { IsString, IsEmail, IsOptional, IsNumber } from "class-validator"
import { ApiProperty } from "@nestjs/swagger"

export class UpdateUserDto {
  @ApiProperty({ example: "John Doe", required: false })
  @IsString()
  @IsOptional()
  fullName?: string

  @ApiProperty({ example: "john@example.com", required: false })
  @IsEmail()
  @IsOptional()
  email?: string

  @ApiProperty({ example: "123 Main St, City, State", required: false })
  @IsString()
  @IsOptional()
  address?: string

  @ApiProperty({ example: 40.7128, required: false })
  @IsNumber()
  @IsOptional()
  latitude?: number

  @ApiProperty({ example: -74.006, required: false })
  @IsNumber()
  @IsOptional()
  longitude?: number

  @ApiProperty({ example: "profile-image-url.jpg", required: false })
  @IsString()
  @IsOptional()
  profileImage?: string

  @ApiProperty({ example: "fcm-token-string", required: false })
  @IsString()
  @IsOptional()
  fcmToken?: string
}
