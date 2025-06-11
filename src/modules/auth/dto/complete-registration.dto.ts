import { IsString, IsEmail, IsOptional, IsNumber, IsEnum, IsDate } from "class-validator"
import { ApiProperty } from "@nestjs/swagger"
import { Gender } from "../../../common/enums/gender.enum"
import { Transform } from "class-transformer"

export class CompleteRegistrationDto {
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

  @ApiProperty({ type: 'string', format: 'binary' })
  @IsOptional()
  profileImage?: any
}
