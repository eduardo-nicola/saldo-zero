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
  RULE_PERIODS,
  TRANSACTION_DIRECTIONS,
  type RulePeriod,
  type TransactionDirection,
} from "@db/enums.js";
import { Category } from "@db/entities/category.entity.js";
import { User } from "@db/entities/user.entity.js";

/**
 * Meta: o "caixinha", régua sobre a categoria no sentido escolhido
 * (`docs/regras-de-negocio/metas-e-limites.md`). Cumprida ou não é cálculo —
 * alvo vs. soma dos pagos do período —, não coluna; excedente não carrega.
 */
@Entity("goals")
@Index("idx_goals_user_category", ["userId", "categoryId"])
@Index("idx_goals_user_period", ["userId", "period"])
@Check("chk_goals_target_positive", "target_cents > 0")
export class Goal {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  userId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "uuid" })
  categoryId: string;

  @ManyToOne(() => Category, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "category_id" })
  category: Category;

  @Column({ type: "enum", enum: RULE_PERIODS, enumName: "rule_period" })
  period: RulePeriod;

  @Column({
    type: "enum",
    enum: TRANSACTION_DIRECTIONS,
    enumName: "transaction_direction",
  })
  direction: TransactionDirection;

  @Column({ type: "bigint", transformer: CENTS })
  targetCents: number;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
