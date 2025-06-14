import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRatingAndCompletionFields1749893038154 implements MigrationInterface {
    name = 'AddRatingAndCompletionFields1749893038154'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add rating and completion fields to orders table
        await queryRunner.query(`ALTER TABLE "orders" ADD "customerRating" integer`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "customerFeedback" character varying`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "ratedAt" TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "completedAt" TIMESTAMP`);

        // Add rating fields to drivers table
        await queryRunner.query(`ALTER TABLE "drivers" ADD "averageRating" numeric(3,2) NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "drivers" ADD "totalRatings" integer NOT NULL DEFAULT '0'`);

        // Create promo_codes table
        await queryRunner.query(`CREATE TABLE "promo_codes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" character varying NOT NULL, "description" text, "discountPercentage" numeric(5,2) NOT NULL, "maxDiscountAmount" numeric(10,2), "minOrderAmount" numeric(10,2), "usageCount" integer NOT NULL DEFAULT '0', "maxUsage" integer, "validFrom" TIMESTAMP NOT NULL, "validUntil" TIMESTAMP NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_2f096c406a9d9d5b8ce204190c3" UNIQUE ("code"), CONSTRAINT "PK_c7b4f01710fda5afa056a2b4a35" PRIMARY KEY ("id"))`);
        
        // Create delivery_settings table
        await queryRunner.query(`CREATE TABLE "delivery_settings" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "baseFee" numeric(10,2) NOT NULL DEFAULT '0', "perKilometerRate" numeric(10,2) NOT NULL DEFAULT '0', "extendedDistanceRate" numeric(10,2) NOT NULL DEFAULT '0', "zoneUpTo" integer, "zoneBeyond" integer, "serviceFee" numeric(10,2) NOT NULL DEFAULT '0', "priorityDeliveryPercentage" numeric(10,2) NOT NULL DEFAULT '0', "heavyPackageFee" numeric(10,2) NOT NULL DEFAULT '0', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_4e465b6ab6d5d228142f32ec5d5" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop rating and completion fields from orders table
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "completedAt"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "ratedAt"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "customerFeedback"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "customerRating"`);

        // Drop rating fields from drivers table
        await queryRunner.query(`ALTER TABLE "drivers" DROP COLUMN "totalRatings"`);
        await queryRunner.query(`ALTER TABLE "drivers" DROP COLUMN "averageRating"`);

        // Drop tables
        await queryRunner.query(`DROP TABLE "delivery_settings"`);
        await queryRunner.query(`DROP TABLE "promo_codes"`);
    }
}
