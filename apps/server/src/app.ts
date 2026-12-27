import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import { errorHandler } from './middleware/error-handler.ts';
import { notFound } from './middleware/not-found.ts';
import { createSecurityHeaders } from './middleware/security-headers.ts';
import { type ApiOptions, createApiRouter } from './routes/index.ts';

export interface AppOptions extends ApiOptions {
  corsOrigins: string[];
  trustedProxies: number;
}

export function createApp(options: AppOptions): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', options.trustedProxies || false);
  app.use(createSecurityHeaders(options.appUrl));
  // Other origins can read public responses, but never with someone's cookies. The web
  // app reaches the API through its own address and does not depend on this.
  app.use(cors({ origin: options.corsOrigins }));
  app.use(express.json({ limit: '20kb' }));
  app.use(cookieParser());

  app.use('/api', createApiRouter(options));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
