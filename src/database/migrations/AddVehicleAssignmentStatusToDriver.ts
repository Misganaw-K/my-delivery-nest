import { MigrationInterface, QueryRunner } from "typeorm";

export class AddVehicleAssignmentStatusToDriver1749894000000 implements MigrationInterface {
    name = 'AddVehicleAssignmentStatusToDriver1749894000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // First, create the enum type if it doesn't exist
        await queryRunner.query(`
            DO $$ BEGIN
                CREATE TYPE "vehicle_assignment_status_enum" AS ENUM('PENDING', 'ASSIGNED', 'UNASSIGNED');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

        // Add the vehicleAssignmentStatus column with default value
        await queryRunner.query(`
            ALTER TABLE "drivers" 
            ADD COLUMN "vehicleAssignmentStatus" 
            "vehicle_assignment_status_enum" NOT NULL DEFAULT 'PENDING'
        `);

        // Update existing drivers who have vehicles to ASSIGNED status
        await queryRunner.query(`
            UPDATE "drivers" 
            SET "vehicleAssignmentStatus" = 'ASSIGNED' 
            WHERE id IN (
                SELECT DISTINCT d.id 
                FROM "drivers" d 
                INNER JOIN "vehicles" v ON v."driverId" = d.id 
                WHERE v."driverId" IS NOT NULL
            )
        `);

        // Update drivers without vehicles to UNASSIGNED status
        await queryRunner.query(`
            UPDATE "drivers" 
            SET "vehicleAssignmentStatus" = 'UNASSIGNED' 
            WHERE id NOT IN (
                SELECT DISTINCT d.id 
                FROM "drivers" d 
                INNER JOIN "vehicles" v ON v."driverId" = d.id 
                WHERE v."driverId" IS NOT NULL
            )
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remove the column
        await queryRunner.query(`ALTER TABLE "drivers" DROP COLUMN "vehicleAssignmentStatus"`);
        
        // Drop the enum type
        await queryRunner.query(`DROP TYPE "vehicle_assignment_status_enum"`);
    }
} 