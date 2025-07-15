import { MigrationInterface, QueryRunner } from "typeorm"

export class AddDestinationIndexToDeliveries1710858123458 implements MigrationInterface {
    name = 'AddDestinationIndexToDeliveries1710858123458'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "deliveries" 
            ADD COLUMN "destinationIndex" integer
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "deliveries" 
            DROP COLUMN "destinationIndex"
        `);
    }
} 