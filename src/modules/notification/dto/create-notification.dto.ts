import { IsEnum, IsString, IsOptional, IsUUID, IsObject } from "class-validator"
import { NotificationType } from "../entities/notification.entity"

export class CreateNotificationDto {
  @IsUUID()
  userId: string

  @IsEnum(NotificationType)
  type: NotificationType

  @IsString()
  title: string

  @IsString()
  message: string

  @IsOptional()
  @IsObject()
  data?: Record<string, any>

  @IsOptional()
  @IsUUID()
  orderId?: string

  @IsOptional()
  @IsUUID()
  driverId?: string

  @IsOptional()
  @IsString()
  imageUrl?: string

  @IsOptional()
  @IsString()
  actionUrl?: string
} 