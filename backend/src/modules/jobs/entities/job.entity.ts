import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, type Relation } from "typeorm";
import { EMBEDDING_DIMENSIONS } from "../../../common/db/constants";
import type { WorkMode } from "../../preferences/entities/preference.entity";
import { JobSource } from "./job-source.entity";

/** A job is shared by all users; per-user data lives in user_jobs and job_scores. */
@Entity("jobs")
@Check("chk_jobs_work_mode", `"work_mode" IN ('remote', 'hybrid', 'onsite')`)
// Not unique: uncertain matches are deliberately stored as separate jobs.
@Index("idx_jobs_normalized_key", ["normalizedKey"])
@Index("idx_jobs_posted_at", ["postedAt"])
export class Job {
  @PrimaryGeneratedColumn("uuid", { primaryKeyConstraintName: "pk_jobs" })
  id!: string;

  @Column({ type: "text" })
  title!: string;

  @Column({ type: "text" })
  company!: string;

  @Column({ type: "text", nullable: true })
  location!: string | null;

  @Column({ name: "work_mode", type: "text", nullable: true })
  workMode!: WorkMode | null;

  @Column({ type: "text" })
  description!: string;

  @Column({ name: "posted_at", type: "timestamptz", nullable: true })
  postedAt!: Date | null;

  @Column({ name: "normalized_key", type: "text" })
  normalizedKey!: string;

  @Column({ type: "vector", length: EMBEDDING_DIMENSIONS, nullable: true })
  embedding!: number[] | null;

  @Column({ name: "possible_duplicate_of", type: "uuid", nullable: true })
  possibleDuplicateOf!: string | null;

  @ManyToOne(() => Job, { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "possible_duplicate_of", foreignKeyConstraintName: "fk_jobs_possible_duplicate" })
  duplicateOf?: Relation<Job>;

  @OneToMany(() => JobSource, (source) => source.job)
  sources?: Relation<JobSource[]>;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}
