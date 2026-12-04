import { Check, Column, Entity, JoinColumn, OneToOne, PrimaryColumn, UpdateDateColumn, type Relation } from "typeorm";
import { User } from "../../users/entities/user.entity";

export type WorkMode = "remote" | "hybrid" | "onsite";

@Entity("preferences")
@Check("chk_preferences_experience", `"min_experience" <= "max_experience"`)
@Check("chk_preferences_notice", `"notice_period" IN ('immediate', '15', '30', '60', '90')`)
@Check("chk_preferences_work_modes", `"work_modes" <@ ARRAY['remote', 'hybrid', 'onsite']::text[]`)
export class Preference {
  @PrimaryColumn({ name: "user_id", type: "uuid", primaryKeyConstraintName: "pk_preferences" })
  userId!: string;

  @OneToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id", foreignKeyConstraintName: "fk_preferences_user" })
  user?: Relation<User>;

  @Column({ type: "text", array: true, default: () => "'{}'" })
  titles!: string[];

  @Column({ type: "text", array: true, default: () => "'{}'" })
  skills!: string[];

  @Column({ name: "min_experience", type: "integer", nullable: true })
  minExperience!: number | null;

  @Column({ name: "max_experience", type: "integer", nullable: true })
  maxExperience!: number | null;

  @Column({ type: "text", array: true, default: () => "'{}'" })
  locations!: string[];

  @Column({ name: "work_modes", type: "text", array: true, default: () => "'{}'" })
  workModes!: WorkMode[];

  @Column({ name: "exclude_words", type: "text", array: true, default: () => "'{}'" })
  excludeWords!: string[];

  /** Kept for the person; job listings do not state it, so it does not affect matching. */
  @Column({ name: "notice_period", type: "text", nullable: true })
  noticePeriod!: "immediate" | "15" | "30" | "60" | "90" | null;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
