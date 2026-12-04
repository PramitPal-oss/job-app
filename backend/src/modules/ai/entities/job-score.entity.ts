import { Check, Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryColumn, type Relation } from "typeorm";
import { Job } from "../../jobs/entities/job.entity";
import { User } from "../../users/entities/user.entity";

export type ScoreKind = "ai" | "basic";
export type ScoreFactor = { label: string; points: number; max: number };

/** Keyed by (user, job, profile version): this is the score cache. */
@Entity("job_scores")
@Check("chk_job_scores_score", `"score" BETWEEN 0 AND 100`)
@Check("chk_job_scores_kind", `"kind" IN ('ai', 'basic')`)
export class JobScore {
  @PrimaryColumn({ name: "user_id", type: "uuid", primaryKeyConstraintName: "pk_job_scores" })
  userId!: string;

  @PrimaryColumn({ name: "job_id", type: "uuid", primaryKeyConstraintName: "pk_job_scores" })
  jobId!: string;

  @PrimaryColumn({ name: "profile_version", type: "integer", primaryKeyConstraintName: "pk_job_scores" })
  profileVersion!: number;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id", foreignKeyConstraintName: "fk_job_scores_user" })
  user?: Relation<User>;

  @ManyToOne(() => Job, { onDelete: "CASCADE" })
  @JoinColumn({ name: "job_id", foreignKeyConstraintName: "fk_job_scores_job" })
  job?: Relation<Job>;

  @Column({ type: "smallint" })
  score!: number;

  @Column({ type: "text" })
  kind!: ScoreKind;

  @Column({ type: "text" })
  reason!: string;

  @Column({ name: "matched_skills", type: "text", array: true, default: () => "'{}'" })
  matchedSkills!: string[];

  @Column({ name: "missing_skills", type: "text", array: true, default: () => "'{}'" })
  missingSkills!: string[];

  @Column({ type: "jsonb", default: () => "'[]'" })
  factors!: ScoreFactor[];

  @Column({ type: "boolean", default: false })
  hidden!: boolean;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}
