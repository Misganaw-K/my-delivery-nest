import { MigrationInterface, QueryRunner } from "typeorm"

export class AddMultiDestinationSupport1710858123457 implements MigrationInterface {
    name = 'AddMultiDestinationSupport1710858123457'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Update TripType enum
        await queryRunner.query(`
            ALTER TYPE "public"."trip_type_enum" ADD VALUE 'MULTI_DESTINATION'
        `)

        // Set default value for tripType
        await queryRunner.query(`
            ALTER TABLE "orders"
            ALTER COLUMN "tripType" SET DEFAULT 'ONE_WAY'
        `)

        // Update additionalDestinations column to include new fields
        await queryRunner.query(`
            ALTER TABLE "orders"
            ALTER COLUMN "additionalDestinations" TYPE jsonb 
            USING "additionalDestinations"::jsonb
        `)

        // Add new columns for recipient information
        await queryRunner.query(`
            ALTER TABLE "orders"
            ADD COLUMN IF NOT EXISTS "pickupRecipient" jsonb,
            ADD COLUMN IF NOT EXISTS "deliveryRecipient" jsonb,
            ADD COLUMN IF NOT EXISTS "senderRecipient" jsonb,
            ADD COLUMN IF NOT EXISTS "isDriverInitiated" boolean DEFAULT false
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remove new columns
        await queryRunner.query(`
            ALTER TABLE "orders"
            DROP COLUMN IF EXISTS "pickupRecipient",
            DROP COLUMN IF EXISTS "deliveryRecipient",
            DROP COLUMN IF EXISTS "senderRecipient",
            DROP COLUMN IF EXISTS "isDriverInitiated"
        `)

        // Remove MULTI_DESTINATION from TripType enum
        // Note: PostgreSQL doesn't support removing enum values directly
        // In a production environment, you would need to:
        // 1. Create a new enum type
        // 2. Update the column to use the new type
        // 3. Drop the old type
    }
} 