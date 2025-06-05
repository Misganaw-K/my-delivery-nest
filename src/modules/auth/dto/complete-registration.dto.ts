import { IsString, IsEmail, IsOptional, IsNumber } from "class-validator"
import { ApiProperty } from "@nestjs/swagger"

export class CompleteRegistrationDto {
  @ApiProperty({ example: "John Doe" })
  @IsString()
  fullName: string

  @ApiProperty({ example: "john@example.com" })
  @IsEmail()
  @IsOptional()
  email?: string

  @ApiProperty({ example: "123 Main St, City, State" })
  @IsString()
  @IsOptional()
  address?: string

  @ApiProperty({ example: 40.7128 })
  @IsNumber()
  @IsOptional()
  latitude?: number

  @ApiProperty({ example: -74.006 })
  @IsNumber()
  @IsOptional()
  longitude?: number
}
