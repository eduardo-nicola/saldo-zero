import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

/**
 * Identidade Google (ADR 003): o usuário nasce no primeiro callback, buscado
 * por `(provider, subject)`. Sessão e estado de login em andamento entram com
 * #19 (`docs/arquitetura/back/banco.md`).
 */
@Entity("users")
@Index("uq_users_provider_subject", ["provider", "subject"], {
  unique: true,
})
export class User {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "text" })
  email: string;

  @Column({ type: "text", nullable: true })
  name: string | null;

  @Column({ type: "varchar", length: 32 })
  provider: string;

  @Column({ type: "text" })
  subject: string;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
