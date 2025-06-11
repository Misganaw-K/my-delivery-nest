import { MigrationInterface, QueryRunner } from "typeorm"

export class FixOrderAndOtpConstraints1710963700000 implements MigrationInterface {
    name = 'FixOrderAndOtpConstraints1710963700000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Fix orders table receiver fields
        // First, temporarily drop NOT NULL constraints if they exist
        await queryRunner.query(`
            DO $$ 
            BEGIN 
                BEGIN
                    ALTER TABLE "orders" ALTER COLUMN "receiverName" DROP NOT NULL;
                    ALTER TABLE "orders" ALTER COLUMN "receiverPhone" DROP NOT NULL;
                EXCEPTION 
                    WHEN undefined_column THEN 
                        NULL;
                END;
            END $$;
        `)

        // Update existing records with default values
        await queryRunner.query(`
            UPDATE "orders" 
            SET 
                "receiverName" = COALESCE("receiverName", 'Unknown Receiver'),
                "receiverPhone" = COALESCE("receiverPhone", '+251000000000')
            WHERE "receiverName" IS NULL OR "receiverPhone" IS NULL
        `)

        // Add NOT NULL constraints back
        await queryRunner.query(`
            ALTER TABLE "orders" 
            ALTER COLUMN "receiverName" SET NOT NULL,
            ALTER COLUMN "receiverPhone" SET NOT NULL
        `)

        // 2. Fix OTP verification type
        // First, check if the old enum type exists and drop it if it does
        await queryRunner.query(`
            DO $$ 
            BEGIN 
                IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'otp_verifications_type_enum') THEN
                    ALTER TABLE "otp_verifications" ALTER COLUMN "type" TYPE VARCHAR(20);
                    DROP TYPE IF EXISTS "otp_verifications_type_enum";
                END IF;
            END $$;
        `)

        // Create new enum type if it doesn't exist
        await queryRunner.query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'otp_type_enum') THEN
                    CREATE TYPE "otp_type_enum" AS ENUM ('login', 'registration');
                END IF;
            END $$;
        `)

        // Update the column type
        await queryRunner.query(`
            ALTER TABLE "otp_verifications" 
            ALTER COLUMN "type" TYPE otp_type_enum 
            USING CASE 
                WHEN "type" = 'login' THEN 'login'::otp_type_enum 
                ELSE 'registration'::otp_type_enum 
            END
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Revert OTP verification type changes
        await queryRunner.query(`
            ALTER TABLE "otp_verifications" ALTER COLUMN "type" TYPE VARCHAR(20)
        `)

        // No need to revert the orders table changes as they are data consistency fixes
    }
} 