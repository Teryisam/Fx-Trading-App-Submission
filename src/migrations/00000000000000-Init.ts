import { MigrationInterface, QueryRunner } from 'typeorm';

export class Init00000000000000 implements MigrationInterface {
  name = 'Init00000000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE "user" ("id" SERIAL NOT NULL, "email" character varying NOT NULL, "password" character varying NOT NULL, "isVerified" boolean NOT NULL DEFAULT false, "otp" character varying, "role" "user_role_enum" NOT NULL DEFAULT 'USER', CONSTRAINT "UQ_e12875dfb3b1d92d7d7c5377e22" UNIQUE ("email"), CONSTRAINT "PK_cace4a159ff9f2512dd42373760" PRIMARY KEY ("id"))`);
    await queryRunner.query(`CREATE TYPE "user_role_enum" AS ENUM('USER', 'ADMIN')`);
    await queryRunner.query(`CREATE TABLE "wallet" ("id" SERIAL NOT NULL, "userId" integer, CONSTRAINT "PK_33aa37f16e4faacb2d1433c7a2d" PRIMARY KEY ("id"))`);
    await queryRunner.query(`CREATE TABLE "wallet_balance" ("id" SERIAL NOT NULL, "currency" character varying NOT NULL, "balance" numeric(18,2) NOT NULL DEFAULT '0', "walletId" integer, CONSTRAINT "PK_03226ebdacce6f900a94e0592fd" PRIMARY KEY ("id"))`);
    await queryRunner.query(`CREATE TYPE "transaction_type_enum" AS ENUM('FUND', 'CONVERT', 'TRADE')`);
    await queryRunner.query(`CREATE TABLE "transaction" ("id" SERIAL NOT NULL, "type" "transaction_type_enum" NOT NULL, "fromCurrency" character varying, "toCurrency" character varying, "amount" numeric(18,2) NOT NULL, "rate" numeric(18,6), "status" character varying NOT NULL DEFAULT 'SUCCESS', "reference" character varying, "idempotencyKey" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "userId" integer, CONSTRAINT "UQ_8d57c8a4b9c553f5f57d514a0e6" UNIQUE ("reference"), CONSTRAINT "UQ_2af3ec1431454fd16f79acf7043" UNIQUE ("idempotencyKey"), CONSTRAINT "PK_4b46f33ccf310b67b7b4e9dfb6e" PRIMARY KEY ("id"))`);
    await queryRunner.query(`ALTER TABLE "wallet" ADD CONSTRAINT "FK_9ede33ad8762aa4ea2f35f145f7" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "wallet_balance" ADD CONSTRAINT "FK_290cc90b0f4b7f3fd21494496d5" FOREIGN KEY ("walletId") REFERENCES "wallet"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "transaction" ADD CONSTRAINT "FK_b1c8d452b6afc5126a6dc07ce86" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "transaction" DROP CONSTRAINT "FK_b1c8d452b6afc5126a6dc07ce86"`);
    await queryRunner.query(`ALTER TABLE "wallet_balance" DROP CONSTRAINT "FK_290cc90b0f4b7f3fd21494496d5"`);
    await queryRunner.query(`ALTER TABLE "wallet" DROP CONSTRAINT "FK_9ede33ad8762aa4ea2f35f145f7"`);
    await queryRunner.query(`DROP TABLE "transaction"`);
    await queryRunner.query(`DROP TYPE "transaction_type_enum"`);
    await queryRunner.query(`DROP TABLE "wallet_balance"`);
    await queryRunner.query(`DROP TABLE "wallet"`);
    await queryRunner.query(`DROP TABLE "user"`);
    await queryRunner.query(`DROP TYPE "user_role_enum"`);
  }
}
