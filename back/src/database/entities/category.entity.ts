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
import { User } from "@db/entities/user.entity.js";

/**
 * Categoria: dois níveis (`parentId` aponta para raiz), sem tipo, nunca
 * apagada — `hidden` tira da escolha de novos lançamentos
 * (`docs/regras-de-negocio/categorias.md`). Que o pai é raiz (não existe neto)
 * a aplicação garante; o banco não expressa isso em `CHECK` (`banco.md`).
 */
@Entity("categories")
@Index("idx_categories_user_parent", ["userId", "parentId"])
@Index("uq_categories_root_name", ["userId", "name"], {
  unique: true,
  where: '"parent_id" IS NULL',
})
@Index("uq_categories_sibling_name", ["userId", "parentId", "name"], {
  unique: true,
  where: '"parent_id" IS NOT NULL',
})
@Check("chk_categories_name_not_empty", "name <> ''")
export class Category {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  userId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "uuid", nullable: true })
  parentId: string | null;

  @ManyToOne(() => Category, { onDelete: "RESTRICT", nullable: true })
  @JoinColumn({ name: "parent_id" })
  parent: Category | null;

  @Column({ type: "text" })
  name: string;

  @Column({ type: "boolean", default: false })
  hidden: boolean;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
