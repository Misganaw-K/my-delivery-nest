import { MigrationInterface, QueryRunner } from "typeorm"

export class AddReceiverFieldsAndFixOtpType1710963900000 implements MigrationInterface {
    name = 'AddReceiverFieldsAndFixOtpType1710963900000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add receiver columns with NOT NULL constraints and default values
        await queryRunner.query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'orders' AND column_name = 'receiverName'
                ) THEN 
                    ALTER TABLE "orders" ADD COLUMN "receiverName" character varying NOT NULL DEFAULT 'Unknown Receiver';
                END IF;
            END $$;
        `)

        await queryRunner.query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'orders' AND column_name = 'receiverPhone'
                ) THEN 
                    ALTER TABLE "orders" ADD COLUMN "receiverPhone" character varying NOT NULL DEFAULT '+251000000000';
                END IF;
            END $$;
        `)

        await queryRunner.query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'orders' AND column_name = 'receiverEmail'
                ) THEN 
                    ALTER TABLE "orders" ADD COLUMN "receiverEmail" character varying;
                END IF;
            END $$;
        `)

        await queryRunner.query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'orders' AND column_name = 'receiverNotes'
                ) THEN 
                    ALTER TABLE "orders" ADD COLUMN "receiverNotes" character varying;
                END IF;
            END $$;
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
            DROP COLUMN IF EXISTS "receiverName",
            DROP COLUMN IF EXISTS "receiverPhone",
            DROP COLUMN IF EXISTS "receiverEmail",
            DROP COLUMN IF EXISTS "receiverNotes"
        `)
    }
} 