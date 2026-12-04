import { createHash, randomBytes, randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { IsNull, LessThan, type DataSource, type EntityManager } from "typeorm";
import { AppError } from "../../common/errors/app-error";
import { Session } from "./entities/session.entity";

export const ACCESS_TTL_SECONDS = 15 * 60;
export const REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60;

export type ClientInfo = { ip: string | null; userAgent: string | null };
export type Tokens = { accessToken: string; refreshToken: string };

// A refresh token is 256 random bits, so a plain SHA-256 is enough (nothing to brute-force).
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const invalid = () => new AppError(401, "UNAUTHENTICATED", "Sign in again");

export class TokenService {
  constructor(
    private readonly db: DataSource,
    private readonly jwtSecret: string,
  ) {}

  signAccess(userId: string) {
    return jwt.sign({}, this.jwtSecret, { algorithm: "HS256", subject: userId, expiresIn: ACCESS_TTL_SECONDS });
  }

  verifyAccess(token: string): string {
    try {
      // Pinning the algorithm blocks "alg" confusion attacks.
      const payload = jwt.verify(token, this.jwtSecret, { algorithms: ["HS256"] });
      if (typeof payload === "string" || !payload.sub) throw invalid();
      return payload.sub;
    } catch {
      throw invalid();
    }
  }

  async issue(userId: string, client: ClientInfo, familyId: string = randomUUID(), manager = this.db.manager): Promise<Tokens> {
    const refreshToken = randomBytes(32).toString("base64url");
    await manager.insert(Session, {
      userId,
      familyId,
      refreshTokenHash: sha256(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TTL_SECONDS * 1000),
      userAgent: client.userAgent?.slice(0, 300) ?? null,
      ip: client.ip,
    });
    return { accessToken: this.signAccess(userId), refreshToken };
  }

  private revokeFamily(manager: EntityManager, familyId: string) {
    return manager.update(Session, { familyId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  /** Runs `fn` while holding a lock on the token's family, so rotation and revocation can't interleave. */
  private async withFamily<T>(token: string, fn: (manager: EntityManager, session: Session) => Promise<T>) {
    return this.db.transaction(async (manager) => {
      const where = { refreshTokenHash: sha256(token) };
      const found = await manager.findOneBy(Session, where);
      if (!found) return null;
      await manager.query("SELECT pg_advisory_xact_lock(hashtext($1))", [found.familyId]);
      return fn(manager, await manager.findOneByOrFail(Session, where));
    });
  }

  async rotate(token: string, client: ClientInfo): Promise<Tokens> {
    const tokens = await this.withFamily(token, async (manager, session) => {
      if (session.revokedAt) {
        // A rotated token came back: assume it was stolen and end every session in the family.
        // Return (not throw) so the revocation is committed.
        await this.revokeFamily(manager, session.familyId);
        return null;
      }
      if (session.expiresAt <= new Date()) return null;
      await manager.update(Session, { id: session.id }, { revokedAt: new Date() });
      return this.issue(session.userId, client, session.familyId, manager);
    });
    if (!tokens) throw invalid();
    return tokens;
  }

  async revoke(token: string) {
    await this.withFamily(token, (manager, session) => this.revokeFamily(manager, session.familyId));
  }

  async deleteExpired() {
    await this.db.getRepository(Session).delete({ expiresAt: LessThan(new Date()) });
  }
}
