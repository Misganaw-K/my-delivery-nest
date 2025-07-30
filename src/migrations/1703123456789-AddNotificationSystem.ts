import { MigrationInterface, QueryRunner } from "typeorm"

export class AddNotificationSystem1703123456789 implements MigrationInterface {
  name = 'AddNotificationSystem1703123456789'

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add notification-related columns to users table
    await queryRunner.query(`
      ALTER TABLE "users" 
      ADD COLUMN "fcmToken" VARCHAR,
      ADD COLUMN "pushNotificationsEnabled" BOOLEAN NOT NULL DEFAULT true,
      ADD COLUMN "emailNotificationsEnabled" BOOLEAN NOT NULL DEFAULT true,
      ADD COLUMN "smsNotificationsEnabled" BOOLEAN NOT NULL DEFAULT true,
      ADD COLUMN "lastLoginAt" TIMESTAMP
    `)

    // Create notification types enum
    await queryRunner.query(`
      CREATE TYPE "public"."notification_type_enum" AS ENUM(
        'NEW_ORDER',
        'ORDER_STATUS_UPDATE',
        'DRIVER_ASSIGNED',
        'ORDER_COMPLETED',
        'ORDER_CANCELLED',
        'PAYMENT_RECEIVED',
        'PROMO_CODE',
        'SYSTEM_ANNOUNCEMENT',
        'DRIVER_AVAILABLE',
        'DRIVER_OFFLINE',
        'RATING_RECEIVED',
        'EARNING_UPDATE'
      )
    `)

    // Create notification status enum
    await queryRunner.query(`
      CREATE TYPE "public"."notification_status_enum" AS ENUM(
        'UNREAD',
        'READ',
        'ARCHIVED'
      )
    `)

    // Create notifications table
    await queryRunner.query(`
      CREATE TABLE "notifications" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "type" "public"."notification_type_enum" NOT NULL,
        "title" character varying NOT NULL,
        "message" text NOT NULL,
        "status" "public"."notification_status_enum" NOT NULL DEFAULT 'UNREAD',
        "data" jsonb,
        "orderId" uuid,
        "driverId" uuid,
        "imageUrl" character varying,
        "actionUrl" character varying,
        "isPushSent" boolean NOT NULL DEFAULT false,
        "readAt" TIMESTAMP,
        "archivedAt" TIMESTAMP,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_notifications_id" PRIMARY KEY ("id")
      )
    `)

    // Create indexes for notifications table
    await queryRunner.query(`
      CREATE INDEX "IDX_notifications_user_status" ON "notifications" ("userId", "status")
    `)
    await queryRunner.query(`
      CREATE INDEX "IDX_notifications_user_created" ON "notifications" ("userId", "createdAt")
    `)
    await queryRunner.query(`
      CREATE INDEX "IDX_notifications_type_status" ON "notifications" ("type", "status")
    `)

    // Add foreign key constraints
    await queryRunner.query(`
      ALTER TABLE "notifications" 
      ADD CONSTRAINT "FK_notifications_user" 
      FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `)

    await queryRunner.query(`
      ALTER TABLE "notifications" 
      ADD CONSTRAINT "FK_notifications_order" 
      FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `)

    await queryRunner.query(`
      ALTER TABLE "notifications" 
      ADD CONSTRAINT "FK_notifications_driver" 
      FOREIGN KEY ("driverId") REFERENCES "drivers"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints
    await queryRunner.query(`ALTER TABLE "notifications" DROP CONSTRAINT "FK_notifications_driver"`)
    await queryRunner.query(`ALTER TABLE "notifications" DROP CONSTRAINT "FK_notifications_order"`)
    await queryRunner.query(`ALTER TABLE "notifications" DROP CONSTRAINT "FK_notifications_user"`)

    // Drop indexes
    await queryRunner.query(`DROP INDEX "IDX_notifications_type_status"`)
    await queryRunner.query(`DROP INDEX "IDX_notifications_user_created"`)
    await queryRunner.query(`DROP INDEX "IDX_notifications_user_status"`)

    // Drop notifications table
    await queryRunner.query(`DROP TABLE "notifications"`)

    // Drop enums
    await queryRunner.query(`DROP TYPE "public"."notification_status_enum"`)
    await queryRunner.query(`DROP TYPE "public"."notification_type_enum"`)

    // Remove notification-related columns from users table
    await queryRunner.query(`
      ALTER TABLE "users" 
      DROP COLUMN "lastLoginAt",
      DROP COLUMN "smsNotificationsEnabled",
      DROP COLUMN "emailNotificationsEnabled",
      DROP COLUMN "pushNotificationsEnabled",
      DROP COLUMN "fcmToken"
    `)
  }
} 