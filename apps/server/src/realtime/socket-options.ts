import type { ServerOptions } from 'socket.io';

/** Below /api, so that a proxy in front of the web app forwards it like everything else. */
export const SOCKET_PATH = '/api/socket';

export function createSocketServerOptions(appUrl: string): Partial<ServerOptions> {
  return {
    path: SOCKET_PATH,
    serveClient: false,
    cors: { origin: appUrl, credentials: true },
    /**
     * Browsers do not apply CORS to WebSockets, so other websites could open one. Only
     * plain reads may come without an origin, because browsers leave it out for those.
     */
    allowRequest(request, decide) {
      const { origin, upgrade } = request.headers;
      const isPlainRead = !origin && !upgrade && request.method === 'GET';
      decide(null, origin === appUrl || isPlainRead);
    },
    // A device that vanishes without saying goodbye is noticed after half a minute.
    pingInterval: 20_000,
    pingTimeout: 10_000,
    connectTimeout: 10_000,
    // Messages from clients are tiny.
    maxHttpBufferSize: 10_000,
  };
}
