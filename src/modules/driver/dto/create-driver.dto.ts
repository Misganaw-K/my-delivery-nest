import {
  IsString,
  IsEmail,
  IsPhoneNumber,
  IsOptional,
  IsDateString,
  ValidateNested,
  IsNumber,
  IsBoolean,
} from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class CreateDriverDto {
  @ApiProperty({ example: "John" })
  @IsString()
  fullName: string;

  @ApiProperty({ example: "john@example.com" })
  @IsEmail()
  email: string;

  @ApiProperty({ example: "+14155552671" })
  @IsPhoneNumber()
  phoneNumber: string;

  @ApiProperty({ example: "1990-01-01" })
  @IsDateString()
  dateOfBirth?: string;

  @ApiProperty({ example: "123 Main St, City" })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({ example: 37.7749 })
  @IsNumber()
  @IsOptional()
  latitude?: number;

  @ApiProperty({ example: -122.4194 })
  @IsNumber()
  @IsOptional()
  longitude?: number;

  @ApiProperty({ example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty()
  @IsOptional()
  driverPhoto?: string;

  @ApiProperty()
  @IsOptional()
  emergencyContactName?: string;

  @ApiProperty()
  @IsOptional()
  emergencyContactPhoneNumber?: string;

  @ApiProperty({ example: 0, required: false })
  @IsOptional()
  balance?: number;
}
