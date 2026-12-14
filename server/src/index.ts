import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.ts';
import { Devices } from '@talk/engine/server';

const port = Number(process.env.PORT ?? 4000);
/** Where the presenter's devices and the stage key are kept. Ticketbox's own data lives in memory. */
const dataDir = process.env.TALK_DATA ?? fileURLToPath(new URL('../data', import.meta.url));
/** The built presentation (`npm run build`). When it exists, this one process serves the whole talk. */
const staticDir = process.env.TALK_STATIC ?? fileURLToPath(new URL('../../presentation/dist', import.meta.url));

const devicesFile = join(dataDir, 'stage.json');
const app = createApp(undefined, new Devices(devicesFile, process.env.TALK_STAGE_KEY));

const servesTalk = existsSync(join(staticDir, 'index.html'));
if (servesTalk) app.use('*', serveStatic({ root: staticDir }));

serve({ fetch: app.fetch, port }, () => {
  console.log(`Talk server listening on http://localhost:${port}`);
  console.log(`Presenter's devices and stage key: ${devicesFile}`);
  console.log(servesTalk ? `Serving the built presentation from ${staticDir}` : 'API only: no built presentation found');
});
