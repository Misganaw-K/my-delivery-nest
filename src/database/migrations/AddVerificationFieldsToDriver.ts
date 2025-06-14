import { MigrationInterface, QueryRunner } from "typeorm"

export class AddVerificationFieldsToDriver1710858000000 implements MigrationInterface {
    name = 'AddVerificationFieldsToDriver1710858000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add isPhoneVerified column
        await queryRunner.query(`
            ALTER TABLE "drivers"
            ADD COLUMN "isPhoneVerified" BOOLEAN NOT NULL DEFAULT false
        `)

        // Add isProfileComplete column
        await queryRunner.query(`
            ALTER TABLE "drivers"
            ADD COLUMN "isProfileComplete" BOOLEAN NOT NULL DEFAULT false
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remove isProfileComplete column
        await queryRunner.query(`
            ALTER TABLE "drivers" DROP COLUMN "isProfileComplete"
        `)

        // Remove isPhoneVerified column
        await queryRunner.query(`
            ALTER TABLE "drivers" DROP COLUMN "isPhoneVerified"
        `)
    }
} 