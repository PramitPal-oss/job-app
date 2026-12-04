import type { DataSource } from "typeorm";
import type { z } from "zod";
import type { ScoringService } from "../jobs/scoring.service";
import { Preference } from "./entities/preference.entity";
import type { preferencesSchema } from "./preferences.schema";

export class PreferencesService {
  constructor(
    private readonly db: DataSource,
    private readonly scoring: ScoringService,
  ) {}

  async get(userId: string) {
    const p = await this.db.getRepository(Preference).findOneBy({ userId });
    return {
      titles: p?.titles ?? [],
      skills: p?.skills ?? [],
      minExperience: p?.minExperience ?? null,
      maxExperience: p?.maxExperience ?? null,
      locations: p?.locations ?? [],
      workModes: p?.workModes ?? [],
      excludeWords: p?.excludeWords ?? [],
      noticePeriod: p?.noticePeriod ?? null,
    };
  }

  async replace(userId: string, input: z.output<typeof preferencesSchema>) {
    await this.db.getRepository(Preference).save({ userId, ...input });
    await this.scoring.rescoreBasic(userId); // saved jobs reflect the change at once
    return this.get(userId);
  }
}
