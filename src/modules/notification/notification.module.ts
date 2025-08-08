import { Module } from "@nestjs/common"
import { TypeOrmModule } from "@nestjs/typeorm"
import { EventEmitterModule } from "@nestjs/event-emitter"

import { NotificationService } from "./notification.service"
import { NotificationController } from "./notification.controller"
import { NotificationHandlers } from "./handlers/notification.handlers"
import { Notification } from "./entities/notification.entity"
import { FirebaseConfigService } from "./firebase-config.service"

@Module({
  imports: [
    TypeOrmModule.forFeature([Notification]),
    EventEmitterModule.forRoot(),
  ],
  controllers: [NotificationController],
  providers: [
    NotificationService,
    NotificationHandlers,
    FirebaseConfigService,
  ],
  exports: [NotificationService],
})
export class NotificationModule {}
