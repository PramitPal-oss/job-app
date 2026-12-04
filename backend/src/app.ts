import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { errorHandler, notFound } from './common/middleware/error-handler';
import { buildOpenApiDocument } from './common/openapi/document';
import { CSRF_HEADER, csrfProtection } from './common/security/csrf';
import { ipRateLimit } from './common/security/rate-limit';
import { createServices, type Infrastructure, type Services } from './container';
import { aiRoutes } from "./modules/ai/ai.routes";
import { authController } from './modules/auth/auth.controller';
import { requireAuth } from './modules/auth/auth.middleware';
import { authRoutes } from './modules/auth/auth.routes';
import { healthRoutes } from './modules/health/health.routes';
import { locationsRoutes } from "./modules/locations/locations.routes";
import { cvReviewRoutes } from './modules/cv-review/cv-review.routes';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes';
import { jobsController } from './modules/jobs/jobs.controller';
import { jobsRoutes } from './modules/jobs/jobs.routes';
import { preferencesController } from './modules/preferences/preferences.controller';
import { preferencesRoutes } from './modules/preferences/preferences.routes';
import { profileController } from './modules/profile/profile.controller';
import { profileRoutes } from './modules/profile/profile.routes';
import { suggestionsRoutes } from "./modules/suggestions/suggestions.routes";
import { trackingController } from './modules/tracking/tracking.controller';
import { trackingRoutes } from './modules/tracking/tracking.routes';
import { usersRoutes } from './modules/users/users.routes';

/** Builds the app without opening ports. Docs are on everywhere except production. */
export function createApp(infra: Infrastructure, services: Services = createServices(infra)) {
  const { env, logger, redis, db } = infra;
  const enableDocs = env.NODE_ENV !== 'production';
  const app = express();
  app.set('trust proxy', env.TRUST_PROXY);

  app.use(pinoHttp({ logger }));
  app.use(helmet());
  // Array form: the header is sent only when the request's Origin matches.
  app.use(
    cors({
      origin: [env.FRONTEND_ORIGIN],
      credentials: true,
      allowedHeaders: ['Content-Type', CSRF_HEADER],
      exposedHeaders: ['Retry-After'],
    }),
  );

  app.use('/api/v1', healthRoutes({ postgres: () => db.query('SELECT 1'), redis: () => redis.ping() }));

  if (enableDocs) {
    const document = buildOpenApiDocument();
    app.get('/api/openapi.json', (_req, res) => void res.json(document));
    app.use(
      '/api/docs',
      swaggerUi.serve,
      swaggerUi.setup(document, {
        swaggerOptions: {
          // "Try it out" must pass the CSRF check like the real frontend does.
          requestInterceptor: (request: { headers: Record<string, string> }) => {
            request.headers['x-csrf-protection'] = '1';
            return request;
          },
        },
      }),
    );
  }

  const auth = requireAuth(services.tokens);
  // Swagger UI is served by the API itself, so its own origin is allowed outside production.
  const ownOrigins = enableDocs ? [`http://localhost:${env.PORT}`, `http://127.0.0.1:${env.PORT}`] : [];
  app.use(
    '/api/v1',
    ipRateLimit(redis, 300, 60),
    (_req, res, next) => {
      res.setHeader('Cache-Control', 'no-store');
      next();
    },
    csrfProtection([env.FRONTEND_ORIGIN, ...ownOrigins]),
    cookieParser(),
    express.json({ limit: '100kb' }),
    authRoutes(authController(services.otp, services.tokens, services.users)),
    usersRoutes(auth, services.users),
    locationsRoutes(auth),
    suggestionsRoutes(auth, services.suggestions),
    aiRoutes(auth, services.allowance),
    profileRoutes(auth, profileController(services.profiles), redis, env.CV_MAX_BYTES),
    preferencesRoutes(auth, preferencesController(services.preferences, env.JSEARCH_MAX_QUERIES)),
    dashboardRoutes(auth, services.dashboard),
    cvReviewRoutes(auth, services.cvReview, redis, env.CV_MAX_BYTES),
    trackingRoutes(auth, trackingController(services.tracking)),
    jobsRoutes(auth, jobsController(services.jobs, services.refresh)),
  );

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
