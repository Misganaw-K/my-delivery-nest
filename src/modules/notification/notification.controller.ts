import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpStatus,
  HttpCode,
} from "@nestjs/common"
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from "@nestjs/swagger"
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard"

import { NotificationService } from "./notification.service"
import { CreateNotificationDto } from "./dto/create-notification.dto"
import { UpdateNotificationDto } from "./dto/update-notification.dto"
import { NotificationResponseDto } from "./dto/notification-response.dto"
import { NotificationStatus, NotificationType } from "./entities/notification.entity"

@ApiTags("Notifications")
@Controller("notifications")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Post()
  @ApiOperation({ summary: "Create a new notification" })
  @ApiResponse({
    status: 201,
    description: "Notification created successfully",
    type: NotificationResponseDto,
  })
  async createNotification(
    @Body() createNotificationDto: CreateNotificationDto,
    @Request() req
  ): Promise<NotificationResponseDto> {
    return this.notificationService.createNotification(createNotificationDto)
  }

  @Get()
  @ApiOperation({ summary: "Get user notifications" })
  @ApiResponse({
    status: 200,
    description: "Notifications retrieved successfully",
    type: [NotificationResponseDto],
  })
  async getUserNotifications(
    @Request() req,
    @Query("page") page: number = 1,
    @Query("limit") limit: number = 20,
    @Query("status") status?: NotificationStatus
  ): Promise<{ notifications: NotificationResponseDto[]; total: number }> {
    return this.notificationService.getUserNotifications(req.user.id, page, limit, status)
  }

  @Get("unread-count")
  @ApiOperation({ summary: "Get unread notification count" })
  @ApiResponse({
    status: 200,
    description: "Unread count retrieved successfully",
    schema: {
      type: "object",
      properties: {
        count: { type: "number" },
      },
    },
  })
  async getUnreadCount(@Request() req): Promise<{ count: number }> {
    const count = await this.notificationService.getUnreadCount(req.user.id)
    return { count }
  }

  @Put(":id")
  @ApiOperation({ summary: "Update notification status" })
  @ApiResponse({
    status: 200,
    description: "Notification updated successfully",
    type: NotificationResponseDto,
  })
  async updateNotification(
    @Param("id") id: string,
    @Body() updateNotificationDto: UpdateNotificationDto,
    @Request() req
  ): Promise<NotificationResponseDto> {
    return this.notificationService.updateNotification(id, req.user.id, updateNotificationDto)
  }

  @Put(":id/read")
  @ApiOperation({ summary: "Mark notification as read" })
  @ApiResponse({
    status: 200,
    description: "Notification marked as read",
    type: NotificationResponseDto,
  })
  async markAsRead(
    @Param("id") id: string,
    @Request() req
  ): Promise<NotificationResponseDto> {
    return this.notificationService.markAsRead(id, req.user.id)
  }

  @Put(":id/archive")
  @ApiOperation({ summary: "Mark notification as archived" })
  @ApiResponse({
    status: 200,
    description: "Notification marked as archived",
    type: NotificationResponseDto,
  })
  async markAsArchived(
    @Param("id") id: string,
    @Request() req
  ): Promise<NotificationResponseDto> {
    return this.notificationService.markAsArchived(id, req.user.id)
  }

  @Put("mark-all-read")
  @ApiOperation({ summary: "Mark all notifications as read" })
  @ApiResponse({
    status: 200,
    description: "All notifications marked as read",
  })
  @HttpCode(HttpStatus.OK)
  async markAllAsRead(@Request() req): Promise<void> {
    await this.notificationService.markAllAsRead(req.user.id)
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete a notification" })
  @ApiResponse({
    status: 204,
    description: "Notification deleted successfully",
  })
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteNotification(
    @Param("id") id: string,
    @Request() req
  ): Promise<void> {
    await this.notificationService.deleteNotification(id, req.user.id)
  }

  @Post("fcm-token")
  @ApiOperation({ summary: "Update FCM token" })
  @ApiResponse({
    status: 200,
    description: "FCM token updated successfully",
  })
  async updateFcmToken(
    @Body() body: { fcmToken: string },
    @Request() req
  ): Promise<void> {
    await this.notificationService.updateFcmToken(req.user.id, body.fcmToken)
  }

  @Post("preferences")
  @ApiOperation({ summary: "Update notification preferences" })
  @ApiResponse({
    status: 200,
    description: "Notification preferences updated successfully",
  })
  async updateNotificationPreferences(
    @Body() preferences: {
      pushNotificationsEnabled?: boolean
      emailNotificationsEnabled?: boolean
      smsNotificationsEnabled?: boolean
    },
    @Request() req
  ): Promise<void> {
    await this.notificationService.updateNotificationPreferences(req.user.id, preferences)
  }

  // Test endpoints for development
  @Post("test/push")
  @ApiOperation({ summary: "Test push notification (development only)" })
  @ApiResponse({
    status: 200,
    description: "Test push notification sent",
  })
  async testPushNotification(
    @Body() body: { 
      title: string
      message: string
      fcmToken?: string
    },
    @Request() req
  ): Promise<{ success: boolean; message: string }> {
    try {
      const fcmToken = body.fcmToken || req.user.fcmToken
      
      if (!fcmToken) {
        return { 
          success: false, 
          message: "No FCM token provided. Please update your FCM token first." 
        }
      }

      await this.notificationService.sendPushNotification(fcmToken, {
        title: body.title,
        body: body.message,
        data: {
          type: "test",
          timestamp: new Date().toISOString(),
        },
      })

      return { 
        success: true, 
        message: "Test push notification sent successfully" 
      }
    } catch (error) {
      return { 
        success: false, 
        message: `Failed to send test push notification: ${error.message}` 
      }
    }
  }

  @Post("test/in-app")
  @ApiOperation({ summary: "Test in-app notification (development only)" })
  @ApiResponse({
    status: 201,
    description: "Test in-app notification created",
    type: NotificationResponseDto,
  })
  async testInAppNotification(
    @Body() body: { 
      title: string
      message: string
      type?: NotificationType
    },
    @Request() req
  ): Promise<NotificationResponseDto> {
    return this.notificationService.createNotification({
      userId: req.user.id,
      type: body.type || NotificationType.SYSTEM_ANNOUNCEMENT,
      title: body.title,
      message: body.message,
      data: {
        test: true,
        timestamp: new Date().toISOString(),
      },
    })
  }

  @Post("test/system-announcement")
  @ApiOperation({ summary: "Test system announcement (development only)" })
  @ApiResponse({
    status: 200,
    description: "Test system announcement sent",
  })
  async testSystemAnnouncement(
    @Body() body: { 
      title: string
      message: string
      targetRoles?: string[]
    }
  ): Promise<{ success: boolean; message: string }> {
    try {
      await this.notificationService.sendSystemAnnouncement({
        title: body.title,
        message: body.message,
        targetRoles: body.targetRoles,
      })

      return { 
        success: true, 
        message: "Test system announcement sent successfully" 
      }
    } catch (error) {
      return { 
        success: false, 
        message: `Failed to send test system announcement: ${error.message}` 
      }
    }
  }

  @Post("test/new-order")
  @ApiOperation({ summary: "Test new order notification (development only)" })
  @ApiResponse({
    status: 200,
    description: "Test new order notification sent",
  })
  async testNewOrderNotification(
    @Body() body: { 
      orderId: string
      pickupAddress: string
      amount: number
    }
  ): Promise<{ success: boolean; message: string }> {
    try {
      await this.notificationService.notifyAvailableDrivers({
        type: NotificationType.NEW_ORDER,
        title: "New Order Available",
        message: `New delivery order from ${body.pickupAddress} - $${body.amount}`,
        orderId: body.orderId,
        data: {
          orderId: body.orderId,
          pickupAddress: body.pickupAddress,
          amount: body.amount,
          test: true,
        },
      })

      return { 
        success: true, 
        message: "Test new order notification sent successfully" 
      }
    } catch (error) {
      return { 
        success: false, 
        message: `Failed to send test new order notification: ${error.message}` 
      }
    }
  }
} 