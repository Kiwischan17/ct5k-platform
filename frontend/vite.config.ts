import {defineConfig, loadEnv, type Plugin} from 'vite';
import react from '@vitejs/plugin-react';
import {Readable} from 'node:stream';
import {createAdvisorHandler} from './server/advisor.mjs';

function advisorDev(env: Record<string, string>): Plugin {
  const handle = createAdvisorHandler({
    apiKey: env.GEMINI_API_KEY,
    model: env.GEMINI_MODEL || undefined,
  });
  return {
    name: 'ct5k-advisor-dev',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.split('?')[0] !== '/api/m4') return next();
        try {
          const method = req.method ?? 'GET';
          const request = new Request(`http://${req.headers.host}/api/m4`, {
            method,
            headers: new Headers(Object.entries(req.headers).flatMap(([key, value]) =>
              value === undefined ? [] : [[key, Array.isArray(value) ? value.join(', ') : value]],
            )),
            ...(method === 'GET' || method === 'HEAD' ? {} : {body: Readable.toWeb(req), duplex: 'half'}),
          } as RequestInit);
          const response = await handle(request);
          res.writeHead(response.status, Object.fromEntries(response.headers));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch {
          res.writeHead(400, {'Content-Type': 'application/json'});
          res.end(JSON.stringify({error: 'Không xử lý được yêu cầu.'}));
        }
      });
    },
  };
}

export default defineConfig(({mode}) => ({
  plugins: [react(), advisorDev(loadEnv(mode, process.cwd(), 'GEMINI_'))],
  server: {proxy: {'/api/spi': 'http://127.0.0.1:8783'}},
}));
