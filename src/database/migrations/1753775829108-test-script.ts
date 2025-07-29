import { MigrationInterface, QueryRunner } from "typeorm";

export class TestScript1753775829108 implements MigrationInterface {
    name = 'TestScript1753775829108'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "promo_codes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" character varying NOT NULL, "description" text, "discountPercentage" numeric(5,2) NOT NULL, "maxDiscountAmount" numeric(10,2), "minOrderAmount" numeric(10,2), "usageCount" integer NOT NULL DEFAULT '0', "maxUsage" integer, "validFrom" TIMESTAMP NOT NULL, "validUntil" TIMESTAMP NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_2f096c406a9d9d5b8ce204190c3" UNIQUE ("code"), CONSTRAINT "PK_c7b4f01710fda5afa056a2b4a35" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "receiverName"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "receiverPhone"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" ADD "receiverPhone" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "receiverName" character varying NOT NULL`);
        await queryRunner.query(`DROP TABLE "promo_codes"`);
    }

}
