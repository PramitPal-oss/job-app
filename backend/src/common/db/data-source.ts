import "reflect-metadata";
import { DataSource } from "typeorm";
import { JobScore } from "../../modules/ai/entities/job-score.entity";
import { Session } from "../../modules/auth/entities/session.entity";
import { JobSource } from "../../modules/jobs/entities/job-source.entity";
import { Job } from "../../modules/jobs/entities/job.entity";
import { Preference } from "../../modules/preferences/entities/preference.entity";
import { Profile } from "../../modules/profile/entities/profile.entity";
import { ApiUsage } from "../../modules/search/entities/api-usage.entity";
import { UserJob } from "../../modules/tracking/entities/user-job.entity";
import { User } from "../../modules/users/entities/user.entity";
import { InitialSchema1796342400000 } from "./migrations/1796342400000-InitialSchema";
import { CvMetadataAndHiddenScores1796400000000 } from "./migrations/1796400000000-CvMetadataAndHiddenScores";
import { ScoreFactors1796450000000 } from "./migrations/1796450000000-ScoreFactors";
import { EducationAndProjects1796500000000 } from "./migrations/1796500000000-EducationAndProjects";
import { HeadlineTopSkillsNotice1796550000000 } from "./migrations/1796550000000-HeadlineTopSkillsNotice";
import { CvReviews1796600000000 } from "./migrations/1796600000000-CvReviews";
import { CvReview } from "../../modules/cv-review/entities/cv-review.entity";

// Listed explicitly (no glob paths), so the same code works under tsx, Vitest and the built output.
export const entities = [CvReview, User, Session, Profile, Preference, Job, JobSource, UserJob, JobScore, ApiUsage];
export const migrations = [InitialSchema1796342400000, CvMetadataAndHiddenScores1796400000000, ScoreFactors1796450000000, EducationAndProjects1796500000000, HeadlineTopSkillsNotice1796550000000, CvReviews1796600000000];

export function createDataSource(url: string) {
  // synchronize stays false everywhere: the schema changes only through migrations.
  return new DataSource({
    type: "postgres",
    url,
    synchronize: false,
    installExtensions: false, // the migration creates the extension
    uuidExtension: "pgcrypto", // makes TypeORM expect the built-in gen_random_uuid()
    entities,
    migrations,
  });
}
