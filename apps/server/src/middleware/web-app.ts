import { type RequestHandler, Router, static as serveStatic } from 'express';

/**
 * Serves the built web app from the same address as the API, so that the session cookie
 * and real-time connections work without anything in between.
 */
export function createWebApp(directory: string): RequestHandler {
  const router = Router();

  // The names of these files change with their content, so they can be kept for good.
  router.use(
    '/assets',
    serveStatic(`${directory}/assets`, { immutable: true, index: false, maxAge: '1y' }),
    // A missing file must not be answered with a page.
    (_req, res) => void res.sendStatus(404),
  );
  router.use(serveStatic(directory, { index: false, maxAge: '1h' }));

  // Every other address is a page of the web app, which decides what to show.
  router.get('/{*path}', (_req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.sendFile('index.html', { root: directory });
  });
  return router;
}
