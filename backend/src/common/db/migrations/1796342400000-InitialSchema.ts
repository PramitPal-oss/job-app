import type { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1796342400000 implements MigrationInterface {
  name = "InitialSchema1796342400000";

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE EXTENSION IF NOT EXISTS vector`);

    await q.query(`
      CREATE TABLE users (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        email text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT pk_users PRIMARY KEY (id),
        CONSTRAINT uq_users_email UNIQUE (email),
        CONSTRAINT chk_users_email_lowercase CHECK (email = lower(email))
      )`);

    await q.query(`
      CREATE TABLE sessions (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL,
        refresh_token_hash text NOT NULL,
        family_id uuid NOT NULL,
        expires_at timestamptz NOT NULL,
        revoked_at timestamptz,
        user_agent text,
        ip inet,
        CONSTRAINT pk_sessions PRIMARY KEY (id),
        CONSTRAINT uq_sessions_refresh_token_hash UNIQUE (refresh_token_hash),
        CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`);
    await q.query(`CREATE INDEX idx_sessions_user_id ON sessions (user_id)`);
    await q.query(`CREATE INDEX idx_sessions_family_id ON sessions (family_id)`);

    await q.query(`
      CREATE TABLE profiles (
        user_id uuid NOT NULL,
        skills text[] NOT NULL DEFAULT '{}',
        years_experience real,
        titles text[] NOT NULL DEFAULT '{}',
        work_history jsonb NOT NULL DEFAULT '[]',
        summary text,
        embedding vector(768),
        source text NOT NULL,
        confirmed_at timestamptz,
        profile_version integer NOT NULL DEFAULT 1,
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT pk_profiles PRIMARY KEY (user_id),
        CONSTRAINT fk_profiles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT chk_profiles_source CHECK (source IN ('ai', 'manual')),
        CONSTRAINT chk_profiles_years CHECK (years_experience >= 0)
      )`);

    await q.query(`
      CREATE TABLE preferences (
        user_id uuid NOT NULL,
        titles text[] NOT NULL DEFAULT '{}',
        skills text[] NOT NULL DEFAULT '{}',
        min_experience integer,
        max_experience integer,
        locations text[] NOT NULL DEFAULT '{}',
        work_modes text[] NOT NULL DEFAULT '{}',
        exclude_words text[] NOT NULL DEFAULT '{}',
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT pk_preferences PRIMARY KEY (user_id),
        CONSTRAINT fk_preferences_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT chk_preferences_experience CHECK (min_experience <= max_experience),
        CONSTRAINT chk_preferences_work_modes CHECK (work_modes <@ ARRAY['remote', 'hybrid', 'onsite']::text[])
      )`);

    await q.query(`
      CREATE TABLE jobs (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        title text NOT NULL,
        company text NOT NULL,
        location text,
        work_mode text,
        description text NOT NULL,
        posted_at timestamptz,
        normalized_key text NOT NULL,
        embedding vector(768),
        possible_duplicate_of uuid,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT pk_jobs PRIMARY KEY (id),
        CONSTRAINT fk_jobs_possible_duplicate FOREIGN KEY (possible_duplicate_of) REFERENCES jobs(id) ON DELETE SET NULL,
        CONSTRAINT chk_jobs_work_mode CHECK (work_mode IN ('remote', 'hybrid', 'onsite'))
      )`);
    await q.query(`CREATE INDEX idx_jobs_normalized_key ON jobs (normalized_key)`);
    await q.query(`CREATE INDEX idx_jobs_posted_at ON jobs (posted_at)`);

    await q.query(`
      CREATE TABLE job_sources (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        job_id uuid NOT NULL,
        platform text NOT NULL,
        external_id text NOT NULL,
        url text NOT NULL,
        CONSTRAINT pk_job_sources PRIMARY KEY (id),
        CONSTRAINT uq_job_sources_platform_external_id UNIQUE (platform, external_id),
        CONSTRAINT fk_job_sources_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
      )`);
    await q.query(`CREATE INDEX idx_job_sources_job_id ON job_sources (job_id)`);

    await q.query(`
      CREATE TABLE user_jobs (
        user_id uuid NOT NULL,
        job_id uuid NOT NULL,
        status text NOT NULL,
        marked_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT pk_user_jobs PRIMARY KEY (user_id, job_id),
        CONSTRAINT fk_user_jobs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_user_jobs_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
        CONSTRAINT chk_user_jobs_status CHECK (status IN ('applied', 'dismissed'))
      )`);
    await q.query(`CREATE INDEX idx_user_jobs_user_status ON user_jobs (user_id, status, marked_at)`);

    await q.query(`
      CREATE TABLE job_scores (
        user_id uuid NOT NULL,
        job_id uuid NOT NULL,
        profile_version integer NOT NULL,
        score smallint NOT NULL,
        kind text NOT NULL,
        reason text NOT NULL,
        matched_skills text[] NOT NULL DEFAULT '{}',
        missing_skills text[] NOT NULL DEFAULT '{}',
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT pk_job_scores PRIMARY KEY (user_id, job_id, profile_version),
        CONSTRAINT fk_job_scores_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_job_scores_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
        CONSTRAINT chk_job_scores_score CHECK (score BETWEEN 0 AND 100),
        CONSTRAINT chk_job_scores_kind CHECK (kind IN ('ai', 'basic'))
      )`);

    await q.query(`
      CREATE TABLE api_usage (
        user_id uuid NOT NULL,
        provider text NOT NULL,
        period text NOT NULL,
        count integer NOT NULL DEFAULT 0,
        CONSTRAINT pk_api_usage PRIMARY KEY (user_id, provider, period),
        CONSTRAINT fk_api_usage_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT chk_api_usage_count CHECK (count >= 0)
      )`);
  }

  async down(q: QueryRunner): Promise<void> {
    // Children first. The vector extension is left in place: other things may use it.
    for (const table of ["api_usage", "job_scores", "user_jobs", "job_sources", "jobs", "preferences", "profiles", "sessions", "users"]) {
      await q.query(`DROP TABLE ${table}`);
    }
  }
}
