import { IsString, IsNotEmpty, IsNumber, IsOptional, IsEnum, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WeightUnit, QuantityUnit } from '../../../common/enums/measurement-unit.enum';

export class ItemDto {
  @ApiProperty({ example: 'Books', description: 'Name or type of the item' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'A box of assorted novels', description: 'Detailed description of the item', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 5.2, description: 'Weight of the item in kilograms', required: false })
  @IsOptional()
  @IsNumber()
  weight?: number;

  @ApiProperty({ example: 'box', description: 'Packaging type (e.g., box, envelope)', required: false })
  @IsOptional()
  @IsString()
  packaging?: string;

  @ApiProperty({ example: 1, description: 'Quantity of the item', required: false })
  @IsOptional()
  @IsNumber()
  quantity?: number;

  @ApiPropertyOptional({ example: '2kg', description: 'Size of the item (e.g., 2kg, 30x20x10cm, etc.)', required: false })
  @IsOptional()
  @IsString()
  itemSize?: string;

  @ApiProperty({ enum: WeightUnit, example: WeightUnit.KILOGRAM, description: 'Unit of measurement for weight', required: false })
  @IsOptional()
  @IsEnum(WeightUnit)
  weightUnit?: WeightUnit;

  @ApiProperty({ enum: QuantityUnit, example: QuantityUnit.PIECE, description: 'Unit of measurement for quantity', required: false })
  @IsOptional()
  @IsEnum(QuantityUnit)
  quantityUnit?: QuantityUnit;

  @ApiPropertyOptional({ type: [String], format: 'binary', description: 'Photos of the item' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photos?: string[];

  @ApiPropertyOptional({ example: 2, description: 'Numeric value for the item size/weight (e.g., 2 for 2kg)', required: false })
  @IsOptional()
  @IsNumber()
  itemSizeValue?: number;

  @ApiPropertyOptional({ enum: WeightUnit, example: WeightUnit.KILOGRAM, description: 'Unit of measurement for item size/weight (e.g., kg, g, lb)', required: false })
  @IsOptional()
  @IsEnum(WeightUnit)
  itemSizeUnit?: WeightUnit;
} 