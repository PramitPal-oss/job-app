import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn, type Relation } from "typeorm";
import { User } from "../../users/entities/user.entity";
import type { ReviewData } from "../cv-review.schema";

/** One saved review per person. The CV file and its text are never stored. */
@Entity("cv_reviews")
export class CvReview {
  @PrimaryColumn({ name: "user_id", type: "uuid", primaryKeyConstraintName: "pk_cv_reviews" })
  userId!: string;

  @OneToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id", foreignKeyConstraintName: "fk_cv_reviews_user" })
  user?: Relation<User>;

  @Column({ type: "jsonb" })
  data!: ReviewData;

  @Column({ name: "reviewed_at", type: "timestamptz" })
  reviewedAt!: Date;
}
