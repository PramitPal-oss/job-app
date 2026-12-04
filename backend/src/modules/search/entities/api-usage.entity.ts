import { Check, Column, Entity, JoinColumn, ManyToOne, PrimaryColumn, type Relation } from "typeorm";
import { User } from "../../users/entities/user.entity";

/** Request counter per user, provider and period (for example "2026-12" or "2026-12-04"). */
@Entity("api_usage")
@Check("chk_api_usage_count", `"count" >= 0`)
export class ApiUsage {
  @PrimaryColumn({ name: "user_id", type: "uuid", primaryKeyConstraintName: "pk_api_usage" })
  userId!: string;

  @PrimaryColumn({ type: "text", primaryKeyConstraintName: "pk_api_usage" })
  provider!: string;

  @PrimaryColumn({ type: "text", primaryKeyConstraintName: "pk_api_usage" })
  period!: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id", foreignKeyConstraintName: "fk_api_usage_user" })
  user?: Relation<User>;

  @Column({ type: "integer", default: 0 })
  count!: number;
}
