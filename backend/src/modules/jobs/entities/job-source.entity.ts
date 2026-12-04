import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique, type Relation } from "typeorm";
import { Job } from "./job.entity";

@Entity("job_sources")
@Unique("uq_job_sources_platform_external_id", ["platform", "externalId"])
@Index("idx_job_sources_job_id", ["jobId"])
export class JobSource {
  @PrimaryGeneratedColumn("uuid", { primaryKeyConstraintName: "pk_job_sources" })
  id!: string;

  @Column({ name: "job_id", type: "uuid" })
  jobId!: string;

  @ManyToOne(() => Job, (job) => job.sources, { onDelete: "CASCADE", nullable: false })
  @JoinColumn({ name: "job_id", foreignKeyConstraintName: "fk_job_sources_job" })
  job?: Relation<Job>;

  @Column({ type: "text" })
  platform!: string;

  @Column({ name: "external_id", type: "text" })
  externalId!: string;

  @Column({ type: "text" })
  url!: string;
}
