import { MigrationInterface, QueryRunner } from "typeorm"

export class AddCompletedToDeliveryStatus1751547500000 implements MigrationInterface {
    name = 'AddCompletedToDeliveryStatus1751547500000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add COMPLETED to delivery status enum
        await queryRunner.query(`
            ALTER TYPE "public"."deliveries_status_enum" ADD VALUE 'COMPLETED'
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Note: PostgreSQL doesn't support removing enum values directly
        // This would require recreating the enum and updating all references
        // For safety, we'll leave the COMPLETED value in the enum
        console.log('Cannot remove COMPLETED from enum - PostgreSQL limitation')
    }
} 