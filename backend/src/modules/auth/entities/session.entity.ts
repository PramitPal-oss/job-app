import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique, type Relation } from "typeorm";
import { User } from "../../users/entities/user.entity";

/** One row per issued refresh token. Rotation revokes a row and adds another in the same family. */
@Entity("sessions")
@Unique("uq_sessions_refresh_token_hash", ["refreshTokenHash"])
@Index("idx_sessions_user_id", ["userId"])
@Index("idx_sessions_family_id", ["familyId"])
export class Session {
  @PrimaryGeneratedColumn("uuid", { primaryKeyConstraintName: "pk_sessions" })
  id!: string;

  @Column({ name: "user_id", type: "uuid" })
  userId!: string;

  @ManyToOne(() => User, { onDelete: "CASCADE", nullable: false })
  @JoinColumn({ name: "user_id", foreignKeyConstraintName: "fk_sessions_user" })
  user?: Relation<User>;

  @Column({ name: "refresh_token_hash", type: "text" })
  refreshTokenHash!: string;

  @Column({ name: "family_id", type: "uuid" })
  familyId!: string;

  @Column({ name: "expires_at", type: "timestamptz" })
  expiresAt!: Date;

  @Column({ name: "revoked_at", type: "timestamptz", nullable: true })
  revokedAt!: Date | null;

  @Column({ name: "user_agent", type: "text", nullable: true })
  userAgent!: string | null;

  @Column({ type: "inet", nullable: true })
  ip!: string | null;
}
