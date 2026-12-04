import type { DataSource } from "typeorm";
import { AppError } from "../../common/errors/app-error";
import { Profile } from "../profile/entities/profile.entity";
import { User } from "./entities/user.entity";

export class UsersService {
  constructor(private readonly db: DataSource) {}

  /** Safe when two first-time sign-ins race: the unique email constraint decides. */
  async findOrCreate(email: string) {
    await this.db.createQueryBuilder().insert().into(User).values({ email }).orIgnore().execute();
    return this.db.getRepository(User).findOneByOrFail({ email });
  }

  async me(id: string) {
    const user = await this.db.getRepository(User).findOneBy({ id });
    if (!user) throw new AppError(401, "UNAUTHENTICATED", "Sign in again");
    const profile = await this.db.getRepository(Profile).findOne({ where: { userId: id }, select: { userId: true, confirmedAt: true } });
    return { id: user.id, email: user.email, createdAt: user.createdAt.toISOString(), profileConfirmed: Boolean(profile?.confirmedAt) };
  }
}
