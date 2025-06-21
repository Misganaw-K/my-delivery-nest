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
  email: string

  @ApiProperty({ example: "123 Main St, City, State", required: false })
  @IsString()
  @IsOptional()
  address?: string

  @ApiProperty({ example: "profile-image-url.jpg", required: false })
  @IsString()
  @IsOptional()
  profileImage?: string

  @ApiProperty({ example: "+2519876543", required: false })
  @IsString()
  @IsOptional()
  phoneNumber?: string
}
