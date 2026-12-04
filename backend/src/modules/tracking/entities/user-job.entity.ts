import { Check, Column, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn, type Relation } from "typeorm";
import { Job } from "../../jobs/entities/job.entity";
import { User } from "../../users/entities/user.entity";

export type UserJobStatus = "applied" | "dismissed";

/** The composite primary key enforces unique(user_id, job_id). "Undo" deletes the row. */
@Entity("user_jobs")
@Check("chk_user_jobs_status", `"status" IN ('applied', 'dismissed')`)
@Index("idx_user_jobs_user_status", ["userId", "status", "markedAt"])
export class UserJob {
  @PrimaryColumn({ name: "user_id", type: "uuid", primaryKeyConstraintName: "pk_user_jobs" })
  userId!: string;

  @PrimaryColumn({ name: "job_id", type: "uuid", primaryKeyConstraintName: "pk_user_jobs" })
  jobId!: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id", foreignKeyConstraintName: "fk_user_jobs_user" })
  user?: Relation<User>;

  @ManyToOne(() => Job, { onDelete: "CASCADE" })
  @JoinColumn({ name: "job_id", foreignKeyConstraintName: "fk_user_jobs_job" })
  job?: Relation<Job>;

  @Column({ type: "text" })
  status!: UserJobStatus;

  @Column({ name: "marked_at", type: "timestamptz", default: () => "now()" })
  markedAt!: Date;
}
