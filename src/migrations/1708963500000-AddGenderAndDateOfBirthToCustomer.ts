import { MigrationInterface, QueryRunner } from "typeorm"

export class AddGenderAndDateOfBirthToCustomer1708963500000 implements MigrationInterface {
    name = 'AddGenderAndDateOfBirthToCustomer1708963500000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Check if enum type exists before creating it
        const enumExists = await queryRunner.query(
            `SELECT EXISTS (
                SELECT 1 FROM pg_type 
                WHERE typname = 'customers_gender_enum'
            )`
        )
        
        if (!enumExists[0].exists) {
            // Create enum type for gender if it doesn't exist
            await queryRunner.query(`CREATE TYPE "public"."customers_gender_enum" AS ENUM('MALE', 'FEMALE', 'OTHER')`)
        }
        
        // Add gender column if it doesn't exist
        await queryRunner.query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'customers' AND column_name = 'gender'
                ) THEN 
                    ALTER TABLE "customers" ADD COLUMN "gender" "public"."customers_gender_enum";
                END IF;
            END $$;
        `)
        
        // Add dateOfBirth column if it doesn't exist
        await queryRunner.query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'customers' AND column_name = 'dateOfBirth'
                ) THEN 
                    ALTER TABLE "customers" ADD COLUMN "dateOfBirth" date;
                END IF;
            END $$;
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop columns if they exist
        await queryRunner.query(`
            DO $$ 
            BEGIN 
                IF EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'customers' AND column_name = 'dateOfBirth'
                ) THEN 
                    ALTER TABLE "customers" DROP COLUMN "dateOfBirth";
                END IF;
                
                IF EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'customers' AND column_name = 'gender'
                ) THEN 
                    ALTER TABLE "customers" DROP COLUMN "gender";
                END IF;
            END $$;
        `)
        
        // Drop enum type if it exists
        await queryRunner.query(`
            DO $$ 
            BEGIN 
                IF EXISTS (
                    SELECT 1 FROM pg_type 
                    WHERE typname = 'customers_gender_enum'
                ) THEN 
                    DROP TYPE "public"."customers_gender_enum";
                END IF;
            END $$;
        `)
    }
} 