import { IsString, IsPhoneNumber, IsOptional } from 'class-validator';
import { RecipientInfo } from '../../../common/interfaces/recipient.interface';

export class RecipientDto implements RecipientInfo {
    @IsString()
    fullName: string;

    @IsPhoneNumber()
    phoneNumber: string;

    @IsOptional()
    @IsString()
    notes?: string;
} 