import { createOddlyServer } from './handler.js';

/**
 * Local / standalone entry point: `npm start` in `server/` listens on
 * PORT (default 4174). Health: GET /health → { ok, persistent }.
 * The hosted web build uses `api/ws.ts` (Vercel Function) instead.
 */

const PORT = Number(process.env.PORT ?? 4174) || 4174;

const { http, wss, persistent } = await createOddlyServer(process.env.DATABASE_URL);

http.listen(PORT, () => {
  console.log(`[oddly-server] listening on :${PORT} (persistent=${persistent})`);
});

process.on('SIGINT', () => {
  wss.close();
  http.close(() => process.exit(0));
});
