import { MigrationInterface, QueryRunner } from "typeorm"

export class AddReceiverFieldsAndFixOtpType1710963900000 implements MigrationInterface {
    name = 'AddReceiverFieldsAndFixOtpType1710963900000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add receiver columns with NOT NULL constraints and default values
        await queryRunner.query(`
            ALTER TABLE "orders" 
            ADD COLUMN "receiverName" character varying NOT NULL DEFAULT 'Unknown Receiver',
            ADD COLUMN "receiverPhone" character varying NOT NULL DEFAULT '+251000000000',
            ADD COLUMN "receiverEmail" character varying,
            ADD COLUMN "receiverNotes" character varying
        `)

        // Remove the default values after adding the columns
        await queryRunner.query(`
            ALTER TABLE "orders" 
            ALTER COLUMN "receiverName" DROP DEFAULT,
            ALTER COLUMN "receiverPhone" DROP DEFAULT
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop receiver columns
        await queryRunner.query(`
            ALTER TABLE "orders" 
            DROP COLUMN "receiverName",
            DROP COLUMN "receiverPhone",
            DROP COLUMN "receiverEmail",
            DROP COLUMN "receiverNotes"
        `)
    }
} 