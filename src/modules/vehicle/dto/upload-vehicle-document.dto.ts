import { IsString, IsEnum, IsDateString, IsOptional } from 'class-validator';

enum DocumentType {
  DRIVER_LICENSE = 'DRIVER_LICENSE',
  VEHICLE_REGISTRATION = 'VEHICLE_REGISTRATION',
  INSURANCE = 'INSURANCE',
  INSPECTION = 'INSPECTION',
  OTHER = 'OTHER',
}

export class UploadVehicleDocumentDto {
  @IsEnum(DocumentType)
  documentType: DocumentType;

  @IsDateString()
  expiryDate: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  documentPath?: string;
} 