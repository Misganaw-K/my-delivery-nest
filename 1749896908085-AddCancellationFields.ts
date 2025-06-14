import { MigrationInterface, QueryRunner } from "typeorm";

export class AddCancellationFields1749896908085 implements MigrationInterface {
    name = 'AddCancellationFields1749896908085'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "delivery_settings" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "baseFee" numeric(10,2) NOT NULL DEFAULT '0', "perKilometerRate" numeric(10,2) NOT NULL DEFAULT '0', "extendedDistanceRate" numeric(10,2) NOT NULL DEFAULT '0', "zoneUpTo" integer, "zoneBeyond" integer, "serviceFee" numeric(10,2) NOT NULL DEFAULT '0', "priorityDeliveryPercentage" numeric(10,2) NOT NULL DEFAULT '0', "heavyPackageFee" numeric(10,2) NOT NULL DEFAULT '0', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_4e465b6ab6d5d228142f32ec5d5" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "promo_codes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" character varying NOT NULL, "description" text, "discountPercentage" numeric(5,2) NOT NULL, "maxDiscountAmount" numeric(10,2), "minOrderAmount" numeric(10,2), "usageCount" integer NOT NULL DEFAULT '0', "maxUsage" integer, "validFrom" TIMESTAMP NOT NULL, "validUntil" TIMESTAMP NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_2f096c406a9d9d5b8ce204190c3" UNIQUE ("code"), CONSTRAINT "PK_c7b4f01710fda5afa056a2b4a35" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "cancellationReason" character varying`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "cancelledAt" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "cancelledAt"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "cancellationReason"`);
        await queryRunner.query(`DROP TABLE "promo_codes"`);
        await queryRunner.query(`DROP TABLE "delivery_settings"`);
    }

}
