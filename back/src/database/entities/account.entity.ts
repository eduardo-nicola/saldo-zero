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
 * Conta: nome + saldo, sem tipo, pode ficar negativa
 * (`docs/regras-de-negocio/contas-e-cartao.md`). `balanceCents` é o que o app
 * mantém na transação que grava o lançamento (`banco.md`).
 */
@Entity("accounts")
@Index("idx_accounts_user", ["userId"])
@Check("chk_accounts_name_not_empty", "name <> ''")
export class Account {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  userId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "text" })
  name: string;

  @Column({ type: "bigint", transformer: CENTS, default: 0 })
  balanceCents: number;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
