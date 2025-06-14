import { MigrationInterface, QueryRunner } from "typeorm"

export class AddPaymentTypeToOrders1710857655124 implements MigrationInterface {
    name = 'AddPaymentTypeToOrders1710857655124'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add PaymentType enum
        await queryRunner.query(`
            CREATE TYPE "public"."payment_type_enum" AS ENUM (
                'CASH_ON_DELIVERY',
                'CBE_BIRR',
                'TELEBIRR',
                'BANK_TRANSFER',
                'CREDIT_CARD',
                'DEBIT_CARD',
                'DIGITAL_WALLET',
                'BANK_DEPOSIT',
                'MOBILE_MONEY',
                'PREPAID',
                'INVOICE',
                'LOYALTY_POINTS',
                'PROMO_CODE',
                'CORPORATE_ACCOUNT'
            )
        `)

        // Add paymentType column to orders table
        await queryRunner.query(`
            ALTER TABLE "orders"
            ADD COLUMN "paymentType" "public"."payment_type_enum" NOT NULL DEFAULT 'CASH_ON_DELIVERY'
        `)

        // Add payment reference column
        await queryRunner.query(`
            ALTER TABLE "orders"
            ADD COLUMN "paymentReference" VARCHAR
        `)

        // Add transaction ID column
        await queryRunner.query(`
            ALTER TABLE "orders"
            ADD COLUMN "transactionId" VARCHAR
        `)

        // Add payment notes column
        await queryRunner.query(`
            ALTER TABLE "orders"
            ADD COLUMN "paymentNotes" VARCHAR
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remove payment-related columns from orders table
        await queryRunner.query(`
            ALTER TABLE "orders" DROP COLUMN "paymentNotes"
        `)

        await queryRunner.query(`
            ALTER TABLE "orders" DROP COLUMN "transactionId"
        `)

        await queryRunner.query(`
            ALTER TABLE "orders" DROP COLUMN "paymentReference"
        `)

        await queryRunner.query(`
            ALTER TABLE "orders" DROP COLUMN "paymentType"
        `)

        // Drop PaymentType enum
        await queryRunner.query(`
            DROP TYPE "public"."payment_type_enum"
        `)
    }
} 