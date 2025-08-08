import { MigrationInterface, QueryRunner } from "typeorm"

export class AddDeliveryOrderFlow1710857655123 implements MigrationInterface {
    name = 'AddDeliveryOrderFlow1710857655123'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add ItemType enum
        await queryRunner.query(`
            CREATE TYPE "public"."item_type_enum" AS ENUM ('PACKAGE', 'GIFT', 'DOCUMENT')
        `)

        // Add TripType enum
        await queryRunner.query(`
            CREATE TYPE "public"."trip_type_enum" AS ENUM ('ONE_WAY', 'ROUND_TRIP')
        `)

        // Add new columns to orders table
        await queryRunner.query(`
            ALTER TABLE "orders"
            ADD COLUMN "itemType" "public"."item_type_enum" NOT NULL DEFAULT 'PACKAGE',
            ADD COLUMN "tripType" "public"."trip_type_enum" NOT NULL DEFAULT 'ONE_WAY',
            ADD COLUMN "additionalDestinations" jsonb,
            ADD COLUMN "isDriverInitiated" boolean NOT NULL DEFAULT false
        `)

        // Add new columns to deliveries table
        await queryRunner.query(`
            ALTER TABLE "deliveries"
            ADD COLUMN "destinationProgress" jsonb,
            ADD COLUMN "isReturnTrip" boolean NOT NULL DEFAULT false
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remove new columns from deliveries table
        await queryRunner.query(`
            ALTER TABLE "deliveries"
            DROP COLUMN "destinationProgress",
            DROP COLUMN "isReturnTrip"
        `)

        // Remove new columns from orders table
        await queryRunner.query(`
            ALTER TABLE "orders"
            DROP COLUMN "itemType",
            DROP COLUMN "tripType",
            DROP COLUMN "additionalDestinations",
            DROP COLUMN "isDriverInitiated"
        `)

        // Drop TripType enum
        await queryRunner.query(`
            DROP TYPE "public"."trip_type_enum"
        `)

        // Drop ItemType enum
        await queryRunner.query(`
            DROP TYPE "public"."item_type_enum"
        `)
    }
} 