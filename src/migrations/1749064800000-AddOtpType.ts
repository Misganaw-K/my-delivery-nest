import { MigrationInterface, QueryRunner } from "typeorm"

export class AddOtpType1749064800000 implements MigrationInterface {
    name = 'AddOtpType1749064800000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add type column with default value
        await queryRunner.query(`ALTER TABLE "otp_verifications" ADD COLUMN IF NOT EXISTS "type" VARCHAR(20) NOT NULL DEFAULT 'login'`)
        
        // Create enum type
        await queryRunner.query(`CREATE TYPE "public"."otp_type_enum" AS ENUM ('login', 'registration')`)
        
        // Convert existing type column to use enum
        await queryRunner.query(`ALTER TABLE "otp_verifications" ALTER COLUMN "type" TYPE "otp_type_enum" USING type::otp_type_enum`)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Convert back to varchar
        await queryRunner.query(`ALTER TABLE "otp_verifications" ALTER COLUMN "type" TYPE VARCHAR(20)`)
        
        // Drop the enum type
        await queryRunner.query(`DROP TYPE "public"."otp_type_enum"`)
        
        // Drop the column
        await queryRunner.query(`ALTER TABLE "otp_verifications" DROP COLUMN "type"`)
    }
} 