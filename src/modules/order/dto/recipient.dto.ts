import { IsString, IsPhoneNumber, IsOptional, IsEmail } from 'class-validator';
import { RecipientInfo } from '../../../common/interfaces/recipient.interface';

export class RecipientDto implements RecipientInfo {
    @IsString()
    fullName: string;

    @IsPhoneNumber()
    phoneNumber: string;

    @IsOptional()
    @IsEmail()
    email?: string;

    @IsOptional()
    @IsString()
    notes?: string;
} 