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
import { User } from "@db/entities/user.entity.js";

/**
 * Cartão: crédito, não conta — sem saldo (`docs/regras-de-negocio/
 * contas-e-cartao.md`). A fatura não é tabela: é a soma das compras não pagas
 * do cartão (`banco.md`). As duas datas são o dia do mês de fechamento e o de
 * vencimento.
 */
@Entity("cards")
@Index("idx_cards_user", ["userId"])
@Check("chk_cards_name_not_empty", "name <> ''")
@Check("chk_cards_credit_limit_positive", "credit_limit_cents > 0")
@Check(
  "chk_cards_statement_closing_day",
  "statement_closing_day BETWEEN 1 AND 31",
)
@Check("chk_cards_statement_due_day", "statement_due_day BETWEEN 1 AND 31")
export class Card {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  userId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "text" })
  name: string;

  @Column({ type: "bigint", transformer: CENTS })
  creditLimitCents: number;

  @Column({ type: "int" })
  statementClosingDay: number;

  @Column({ type: "int" })
  statementDueDay: number;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
