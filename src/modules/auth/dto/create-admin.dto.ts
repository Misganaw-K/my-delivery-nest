import { IsEmail, IsString, MinLength } from "class-validator"
import { ApiProperty } from "@nestjs/swagger"

export class CreateAdminDto {
  @ApiProperty({ example: "admin@example.com" })
  @IsEmail()
  email: string

  @ApiProperty({ example: "password123" })
  @IsString()
  @MinLength(6)
  password: string

  @ApiProperty({ example: "John Admin" })
  @IsString()
  fullName: string

  @ApiProperty({ example: "+251989098765" })
  @IsString()
  phoneNumber: string
}
