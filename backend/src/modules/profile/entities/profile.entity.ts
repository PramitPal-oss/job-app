import { Check, Column, Entity, JoinColumn, OneToOne, PrimaryColumn, UpdateDateColumn, type Relation } from "typeorm";
import { EMBEDDING_DIMENSIONS } from "../../../common/db/constants";
import { User } from "../../users/entities/user.entity";

export type ProfileSource = "ai" | "manual";
/** `summary` and `description` hold one bullet point per line. */
export type WorkHistoryItem = { company: string; title: string; location?: string; start?: string; end?: string; summary?: string };
export type EducationItem = { institution: string; degree: string; location?: string; start?: string; end?: string; grade?: string };
export type ProjectItem = { name: string; technologies?: string; description?: string };

@Entity("profiles")
@Check("chk_profiles_source", `"source" IN ('ai', 'manual')`)
@Check("chk_profiles_years", `"years_experience" >= 0`)
export class Profile {
  @PrimaryColumn({ name: "user_id", type: "uuid", primaryKeyConstraintName: "pk_profiles" })
  userId!: string;

  @OneToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id", foreignKeyConstraintName: "fk_profiles_user" })
  user?: Relation<User>;

  @Column({ type: "text", array: true, default: () => "'{}'" })
  skills!: string[];

  @Column({ name: "years_experience", type: "real", nullable: true })
  yearsExperience!: number | null;

  @Column({ type: "text", array: true, default: () => "'{}'" })
  titles!: string[];

  @Column({ name: "work_history", type: "jsonb", default: () => "'[]'" })
  workHistory!: WorkHistoryItem[];

  @Column({ type: "jsonb", default: () => "'[]'" })
  education!: EducationItem[];

  @Column({ type: "jsonb", default: () => "'[]'" })
  projects!: ProjectItem[];

  @Column({ type: "text", nullable: true })
  headline!: string | null;

  /** Up to five starred skills; they weigh more in scoring. */
  @Column({ name: "top_skills", type: "text", array: true, default: () => "'{}'" })
  topSkills!: string[];

  @Column({ type: "text", nullable: true })
  summary!: string | null;

  @Column({ type: "vector", length: EMBEDDING_DIMENSIONS, nullable: true })
  embedding!: number[] | null;

  @Column({ type: "text" })
  source!: ProfileSource;

  /** Matching starts only once this is set. */
  @Column({ name: "confirmed_at", type: "timestamptz", nullable: true })
  confirmedAt!: Date | null;

  /** Bumped on every edit, so cached scores for older versions are ignored. */
  @Column({ name: "profile_version", type: "integer", default: 1 })
  profileVersion!: number;

  @Column({ name: "cv_uploaded_at", type: "timestamptz", nullable: true })
  cvUploadedAt!: Date | null;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
