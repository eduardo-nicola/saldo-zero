import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Esqueleto do banco (issue #7): as seis tabelas de `docs/arquitetura/back/banco.md`.
 * Escrita à mão — as `CHECK`, os índices parciais e o `NULLS NOT DISTINCT` não
 * caberiam em `migration:generate`; a classe `Transaction` espelha este SQL.
 */
export class Esqueleto1797549010228 implements MigrationInterface {
  name = "Esqueleto1797549010228";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "transaction_kind" AS ENUM ('one_off', 'installment', 'recurrence', 'transfer');
      CREATE TYPE "transaction_state" AS ENUM ('paid', 'unpaid');
      CREATE TYPE "transaction_direction" AS ENUM ('expense', 'income');
      CREATE TYPE "rule_period" AS ENUM ('week', 'month', 'year');

      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "email" text NOT NULL,
        "name" text,
        "provider" character varying(32) NOT NULL,
        "subject" text NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_users" PRIMARY KEY ("id")
      );
      CREATE UNIQUE INDEX "uq_users_provider_subject" ON "users" ("provider", "subject");

      CREATE TABLE "accounts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "name" text NOT NULL,
        "balance_cents" bigint NOT NULL DEFAULT 0,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_accounts" PRIMARY KEY ("id"),
        CONSTRAINT "chk_accounts_name_not_empty" CHECK ("name" <> ''),
        CONSTRAINT "fk_accounts_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      );
      CREATE INDEX "idx_accounts_user" ON "accounts" ("user_id");

      CREATE TABLE "cards" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "name" text NOT NULL,
        "credit_limit_cents" bigint NOT NULL,
        "statement_closing_day" integer NOT NULL,
        "statement_due_day" integer NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_cards" PRIMARY KEY ("id"),
        CONSTRAINT "chk_cards_name_not_empty" CHECK ("name" <> ''),
        CONSTRAINT "chk_cards_credit_limit_positive" CHECK ("credit_limit_cents" > 0),
        CONSTRAINT "chk_cards_statement_closing_day" CHECK ("statement_closing_day" BETWEEN 1 AND 31),
        CONSTRAINT "chk_cards_statement_due_day" CHECK ("statement_due_day" BETWEEN 1 AND 31),
        CONSTRAINT "fk_cards_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      );
      CREATE INDEX "idx_cards_user" ON "cards" ("user_id");

      CREATE TABLE "categories" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "parent_id" uuid,
        "name" text NOT NULL,
        "hidden" boolean NOT NULL DEFAULT false,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_categories" PRIMARY KEY ("id"),
        CONSTRAINT "chk_categories_name_not_empty" CHECK ("name" <> ''),
        CONSTRAINT "fk_categories_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_categories_parent" FOREIGN KEY ("parent_id") REFERENCES "categories"("id") ON DELETE RESTRICT
      );
      CREATE INDEX "idx_categories_user_parent" ON "categories" ("user_id", "parent_id");
      /* Pai e filho homônimos em pais diferentes é permitido; irmãos homônimos, não
         (docs/regras-de-negocio/categorias.md). Raiz tem parent_id NULL, e NULL não
         choca em índice único comum: por isso o NULLS NOT DISTINCT só no primeiro. */
      CREATE UNIQUE INDEX "uq_categories_root_name" ON "categories" ("user_id", "name") NULLS NOT DISTINCT WHERE "parent_id" IS NULL;
      CREATE UNIQUE INDEX "uq_categories_sibling_name" ON "categories" ("user_id", "parent_id", "name") WHERE "parent_id" IS NOT NULL;

      CREATE TABLE "transactions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "kind" "transaction_kind" NOT NULL,
        "direction" "transaction_direction",
        "state" "transaction_state" NOT NULL,
        "date" date NOT NULL,
        "amount_cents" bigint NOT NULL,
        "description" text,
        "category_id" uuid,
        "source_account_id" uuid,
        "source_card_id" uuid,
        "target_account_id" uuid,
        "target_card_id" uuid,
        "purchase_id" uuid,
        "recurrence_id" uuid,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_transactions" PRIMARY KEY ("id"),
        CONSTRAINT "chk_transactions_amount_not_zero" CHECK ("amount_cents" <> 0),
        CONSTRAINT "chk_transactions_transfer_shape" CHECK (
          "kind" <> 'transfer' OR (
            "direction" IS NULL
            AND "category_id" IS NULL
            AND "state" = 'paid'
            AND "amount_cents" > 0
            AND "source_account_id" IS NOT NULL
            AND "source_card_id" IS NULL
            AND ("target_account_id" IS NOT NULL) <> ("target_card_id" IS NOT NULL)
            AND ("target_account_id" IS NULL OR "target_account_id" <> "source_account_id")
          )
        ),
        CONSTRAINT "chk_transactions_direction_required" CHECK (
          "kind" = 'transfer' OR "direction" IS NOT NULL
        ),
        CONSTRAINT "chk_transactions_expense_no_target" CHECK (
          "direction" IS DISTINCT FROM 'expense'
          OR ("target_account_id" IS NULL AND "target_card_id" IS NULL)
        ),
        CONSTRAINT "chk_transactions_income_no_source" CHECK (
          "direction" IS DISTINCT FROM 'income'
          OR ("source_account_id" IS NULL AND "source_card_id" IS NULL)
        ),
        CONSTRAINT "chk_transactions_paid_expense_source" CHECK (
          "state" <> 'paid'
          OR "direction" IS DISTINCT FROM 'expense'
          OR ("source_account_id" IS NOT NULL) <> ("source_card_id" IS NOT NULL)
        ),
        CONSTRAINT "chk_transactions_paid_income_target" CHECK (
          "state" <> 'paid'
          OR "direction" IS DISTINCT FROM 'income'
          OR ("target_account_id" IS NOT NULL) <> ("target_card_id" IS NOT NULL)
        ),
        CONSTRAINT "chk_transactions_installment_purchase" CHECK (
          ("kind" = 'installment') = ("purchase_id" IS NOT NULL)
        ),
        CONSTRAINT "chk_transactions_recurrence_group" CHECK (
          ("kind" = 'recurrence') = ("recurrence_id" IS NOT NULL)
        ),
        CONSTRAINT "fk_transactions_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_transactions_category" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT,
        CONSTRAINT "fk_transactions_source_account" FOREIGN KEY ("source_account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT,
        CONSTRAINT "fk_transactions_source_card" FOREIGN KEY ("source_card_id") REFERENCES "cards"("id") ON DELETE RESTRICT,
        CONSTRAINT "fk_transactions_target_account" FOREIGN KEY ("target_account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT,
        CONSTRAINT "fk_transactions_target_card" FOREIGN KEY ("target_card_id") REFERENCES "cards"("id") ON DELETE RESTRICT
      );
      CREATE INDEX "idx_transactions_user_date" ON "transactions" ("user_id", "date");
      CREATE INDEX "idx_transactions_user_paid_date" ON "transactions" ("user_id", "date") WHERE "state" = 'paid';
      CREATE INDEX "idx_transactions_user_unpaid_date" ON "transactions" ("user_id", "date") WHERE "state" = 'unpaid';
      CREATE INDEX "idx_transactions_user_category_paid" ON "transactions" ("user_id", "category_id") WHERE "state" = 'paid';
      CREATE INDEX "idx_transactions_card_unpaid" ON "transactions" ("source_card_id", "date") WHERE "state" = 'unpaid' AND "source_card_id" IS NOT NULL;
      CREATE INDEX "idx_transactions_purchase" ON "transactions" ("purchase_id") WHERE "purchase_id" IS NOT NULL;
      CREATE INDEX "idx_transactions_recurrence" ON "transactions" ("recurrence_id", "date") WHERE "recurrence_id" IS NOT NULL;

      CREATE TABLE "limits" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "category_id" uuid NOT NULL,
        "period" "rule_period" NOT NULL,
        "direction" "transaction_direction" NOT NULL,
        "target_cents" bigint NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_limits" PRIMARY KEY ("id"),
        CONSTRAINT "chk_limits_target_positive" CHECK ("target_cents" > 0),
        CONSTRAINT "fk_limits_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_limits_category" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT
      );
      CREATE INDEX "idx_limits_user_category" ON "limits" ("user_id", "category_id");
      CREATE INDEX "idx_limits_user_period" ON "limits" ("user_id", "period");

      CREATE TABLE "goals" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "category_id" uuid NOT NULL,
        "period" "rule_period" NOT NULL,
        "direction" "transaction_direction" NOT NULL,
        "target_cents" bigint NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_goals" PRIMARY KEY ("id"),
        CONSTRAINT "chk_goals_target_positive" CHECK ("target_cents" > 0),
        CONSTRAINT "fk_goals_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_goals_category" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT
      );
      CREATE INDEX "idx_goals_user_category" ON "goals" ("user_id", "category_id");
      CREATE INDEX "idx_goals_user_period" ON "goals" ("user_id", "period");
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE "goals";
      DROP TABLE "limits";
      DROP TABLE "transactions";
      DROP TABLE "categories";
      DROP TABLE "cards";
      DROP TABLE "accounts";
      DROP TABLE "users";
      DROP TYPE "rule_period";
      DROP TYPE "transaction_direction";
      DROP TYPE "transaction_state";
      DROP TYPE "transaction_kind";
    `);
  }
}
