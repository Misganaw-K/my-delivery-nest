import { MigrationInterface, QueryRunner } from "typeorm"

export class UpdateOrderDeliveryRelation1710858123459 implements MigrationInterface {
    name = 'UpdateOrderDeliveryRelation1710858123459'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // This migration is for the entity relationship change from OneToOne to OneToMany
        // The actual database schema doesn't need to change since the foreign key is on the deliveries table
        // We just need to ensure the destinationIndex column exists
        await queryRunner.query(`
            ALTER TABLE "deliveries" 
            ADD COLUMN IF NOT EXISTS "destinationIndex" integer
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remove the destinationIndex column if needed
        await queryRunner.query(`
            ALTER TABLE "deliveries" 
            DROP COLUMN IF EXISTS "destinationIndex"
        `);
    }
} 