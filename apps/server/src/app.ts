import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import { errorHandler } from './middleware/error-handler.ts';
import { notFound } from './middleware/not-found.ts';
import { apiSecurityHeaders, createSecurityHeaders } from './middleware/security-headers.ts';
import { createWebApp } from './middleware/web-app.ts';
import { type ApiOptions, createApiRouter } from './routes/index.ts';

export interface AppOptions extends ApiOptions {
  corsOrigins: string[];
  trustedProxies: number;
  /** The built web app, if this server delivers it as well. */
  webDirectory?: string;
}

export function createApp(options: AppOptions): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', options.trustedProxies || false);
  app.use(createSecurityHeaders(options.appUrl));
  app.use('/api', apiSecurityHeaders);
  // Other origins can read public responses, but never with someone's cookies. The web
  // app reaches the API through its own address and does not depend on this.
  app.use(cors({ origin: options.corsOrigins }));
  app.use(express.json({ limit: '20kb' }));
  app.use(cookieParser());

  app.use('/api', createApiRouter(options), notFound);
  if (options.webDirectory) app.use(createWebApp(options.webDirectory));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
