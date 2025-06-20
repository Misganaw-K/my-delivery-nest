import { MigrationInterface, QueryRunner } from "typeorm";

export class AddDriverAvailabilityFields1718640000000 implements MigrationInterface {
    name = 'AddDriverAvailabilityFields1718640000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "drivers" 
            ADD COLUMN "isOnline" BOOLEAN NOT NULL DEFAULT false,
            ADD COLUMN "isAvailable" BOOLEAN NOT NULL DEFAULT false,
            ADD COLUMN "lastOnlineAt" TIMESTAMP,
            ADD COLUMN "lastLocationUpdate" TIMESTAMP
        `);

        // Add indexes for better performance
        await queryRunner.query(`
            CREATE INDEX "IDX_drivers_online_available" ON "drivers" ("isOnline", "isAvailable")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_drivers_location" ON "drivers" ("latitude", "longitude")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_drivers_approval_status" ON "drivers" ("approvalStatus", "isActive")
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "IDX_drivers_approval_status"`);
        await queryRunner.query(`DROP INDEX "IDX_drivers_location"`);
        await queryRunner.query(`DROP INDEX "IDX_drivers_online_available"`);
        
        await queryRunner.query(`
            ALTER TABLE "drivers" 
            DROP COLUMN "lastLocationUpdate",
            DROP COLUMN "lastOnlineAt",
            DROP COLUMN "isAvailable",
            DROP COLUMN "isOnline"
        `);
    }
} 