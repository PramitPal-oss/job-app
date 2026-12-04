import { Check, Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, Unique } from "typeorm";

// Every column states its type: we don't rely on emitted decorator metadata (tsx doesn't produce it).
@Entity("users")
@Unique("uq_users_email", ["email"])
@Check("chk_users_email_lowercase", `"email" = lower("email")`)
export class User {
  @PrimaryGeneratedColumn("uuid", { primaryKeyConstraintName: "pk_users" })
  id!: string;

  @Column({ type: "text" })
  email!: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}
