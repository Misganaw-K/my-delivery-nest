import { IsString, IsNotEmpty, IsNumber, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { WeightUnit } from '../../../common/enums/measurement-unit.enum';
import { QuantityUnit } from '../../../common/enums/measurement-unit.enum';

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

  @ApiProperty({ example: '30x20x15 cm', description: 'Size of the item (e.g., 30x20x15 cm, 2 kg, 1 dozen)', required: false })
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
} 