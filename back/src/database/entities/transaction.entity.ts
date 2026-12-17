import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { CENTS } from "@db/cents.js";
import {
  TRANSACTION_DIRECTIONS,
  TRANSACTION_KINDS,
  TRANSACTION_STATES,
  type TransactionDirection,
  type TransactionKind,
  type TransactionState,
} from "@db/enums.js";
import { Account } from "@db/entities/account.entity.js";
import { Card } from "@db/entities/card.entity.js";
import { Category } from "@db/entities/category.entity.js";
import { User } from "@db/entities/user.entity.js";

/**
 * Lançamento: a menor linha de dinheiro do app — uma data só, estado, valor em
 * centavos (`docs/regras-de-negocio/tipos-de-lancamento.md`). A compra que
 * origina parcelas nunca é linha: as parcelas compartilham `purchaseId`.
 * Recorrência existe como ocorrências-materializadas, que compartilham
 * `recurrenceId` (`docs/arquitetura/back/banco.md`).
 */
@Entity("transactions")
@Index("idx_transactions_user_date", ["userId", "date"])
@Index("idx_transactions_user_paid_date", ["userId", "date"], {
  where: "\"state\" = 'paid'",
})
@Index("idx_transactions_user_unpaid_date", ["userId", "date"], {
  where: "\"state\" = 'unpaid'",
})
@Index("idx_transactions_user_category_paid", ["userId", "categoryId"], {
  where: "\"state\" = 'paid'",
})
@Index("idx_transactions_card_unpaid", ["sourceCardId", "date"], {
  where: '"state" = \'unpaid\' AND "source_card_id" IS NOT NULL',
})
@Index("idx_transactions_purchase", ["purchaseId"], {
  where: '"purchase_id" IS NOT NULL',
})
@Index("idx_transactions_recurrence", ["recurrenceId", "date"], {
  where: '"recurrence_id" IS NOT NULL',
})
@Check("chk_transactions_amount_not_zero", "amount_cents <> 0")
@Check(
  "chk_transactions_transfer_shape",
  `kind <> 'transfer' OR (
    direction IS NULL
    AND category_id IS NULL
    AND state = 'paid'
    AND amount_cents > 0
    AND source_account_id IS NOT NULL
    AND source_card_id IS NULL
    AND (target_account_id IS NOT NULL) <> (target_card_id IS NOT NULL)
    AND (target_account_id IS NULL OR target_account_id <> source_account_id)
  )`,
)
@Check(
  "chk_transactions_direction_required",
  "kind = 'transfer' OR direction IS NOT NULL",
)
@Check(
  "chk_transactions_expense_no_target",
  `direction IS DISTINCT FROM 'expense'
    OR (target_account_id IS NULL AND target_card_id IS NULL)`,
)
@Check(
  "chk_transactions_income_no_source",
  `direction IS DISTINCT FROM 'income'
    OR (source_account_id IS NULL AND source_card_id IS NULL)`,
)
@Check(
  "chk_transactions_paid_expense_source",
  `state <> 'paid'
    OR direction IS DISTINCT FROM 'expense'
    OR (source_account_id IS NOT NULL) <> (source_card_id IS NOT NULL)`,
)
@Check(
  "chk_transactions_paid_income_target",
  `state <> 'paid'
    OR direction IS DISTINCT FROM 'income'
    OR (target_account_id IS NOT NULL) <> (target_card_id IS NOT NULL)`,
)
@Check(
  "chk_transactions_installment_purchase",
  "(kind = 'installment') = (purchase_id IS NOT NULL)",
)
@Check(
  "chk_transactions_recurrence_group",
  "(kind = 'recurrence') = (recurrence_id IS NOT NULL)",
)
export class Transaction {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  userId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({
    type: "enum",
    enum: TRANSACTION_KINDS,
    enumName: "transaction_kind",
  })
  kind: TransactionKind;

  @Column({
    type: "enum",
    enum: TRANSACTION_DIRECTIONS,
    enumName: "transaction_direction",
    nullable: true,
  })
  direction: TransactionDirection | null;

  @Column({
    type: "enum",
    enum: TRANSACTION_STATES,
    enumName: "transaction_state",
  })
  state: TransactionState;

  /** Data do dia em que o dinheiro sai (ou entra) — calendário civil, uma só. */
  @Column({ type: "date" })
  date: string;

  @Column({ type: "bigint", transformer: CENTS })
  amountCents: number;

  @Column({ type: "text", nullable: true })
  description: string | null;

  @Column({ type: "uuid", nullable: true })
  categoryId: string | null;

  @ManyToOne(() => Category, { onDelete: "RESTRICT", nullable: true })
  @JoinColumn({ name: "category_id" })
  category: Category | null;

  /** Conta de onde o dinheiro sai: despesa paga, origem da transferência. */
  @Column({ type: "uuid", nullable: true })
  sourceAccountId: string | null;

  @ManyToOne(() => Account, { onDelete: "RESTRICT", nullable: true })
  @JoinColumn({ name: "source_account_id" })
  sourceAccount: Account | null;

  /** Cartão de onde a despesa nasce: compra não paga, parcela de fatura. */
  @Column({ type: "uuid", nullable: true })
  sourceCardId: string | null;

  @ManyToOne(() => Card, { onDelete: "RESTRICT", nullable: true })
  @JoinColumn({ name: "source_card_id" })
  sourceCard: Card | null;

  /** Conta para onde o dinheiro entra: receita paga, destino da transferência. */
  @Column({ type: "uuid", nullable: true })
  targetAccountId: string | null;

  @ManyToOne(() => Account, { onDelete: "RESTRICT", nullable: true })
  @JoinColumn({ name: "target_account_id" })
  targetAccount: Account | null;

  /** Cartão onde a receita entra: devolução que credita na fatura. */
  @Column({ type: "uuid", nullable: true })
  targetCardId: string | null;

  @ManyToOne(() => Card, { onDelete: "RESTRICT", nullable: true })
  @JoinColumn({ name: "target_card_id" })
  targetCard: Card | null;

  /** Agrupa as parcelas de uma mesma compra; a compra nunca é linha. */
  @Column({ type: "uuid", nullable: true })
  purchaseId: string | null;

  /** Agrupa as ocorrências materializadas de uma mesma recorrência. */
  @Column({ type: "uuid", nullable: true })
  recurrenceId: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
