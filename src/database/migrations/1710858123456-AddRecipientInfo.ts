import { MigrationInterface, QueryRunner } from "typeorm"

export class AddRecipientInfo1710858123456 implements MigrationInterface {
    name = 'AddRecipientInfo1710858123456'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add recipient columns to orders table
        await queryRunner.query(`
            ALTER TABLE "orders"
            ADD COLUMN "pickupRecipient" jsonb,
            ADD COLUMN "deliveryRecipient" jsonb
        `)

        // Update additionalDestinations column to include recipient info
        await queryRunner.query(`
            ALTER TABLE "orders"
            ALTER COLUMN "additionalDestinations" TYPE jsonb USING "additionalDestinations"::jsonb
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remove recipient columns from orders table
        await queryRunner.query(`
            ALTER TABLE "orders"
            DROP COLUMN "pickupRecipient",
            DROP COLUMN "deliveryRecipient"
        `)

        // Revert additionalDestinations column
        await queryRunner.query(`
            ALTER TABLE "orders"
            ALTER COLUMN "additionalDestinations" TYPE jsonb USING "additionalDestinations"::jsonb
        `)
    }
} 