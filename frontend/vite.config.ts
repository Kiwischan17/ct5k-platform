import {defineConfig, loadEnv, type Plugin} from 'vite';
import react from '@vitejs/plugin-react';
import {Readable} from 'node:stream';
import {fileURLToPath} from 'node:url';
import {uiStringsPlugin} from './server/uiStrings.mjs';
import {createTranslateHandler} from './server/translate.mjs';
import {createAdvisorHandler} from './server/advisor.mjs';
import {handleNews} from './server/news.mjs';
import {handleSheets} from './server/sheets.mjs';

function sheetsDev(): Plugin {
  return {name:'ct5k-sheets-dev',configureServer(server){
    server.middlewares.use(async(req,res,next)=>{
      if(req.url?.split('?')[0]!=='/api/sheets')return next();
      try{
        const response=await handleSheets(new Request(new URL(req.url,'http://localhost'),{method:req.method??'GET'}));
        res.writeHead(response.status,Object.fromEntries(response.headers));
        res.end(Buffer.from(await response.arrayBuffer()));
      }catch{res.writeHead(502,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Không đọc được Google Sheets'}))}
    });
  }};
}
function newsDev(): Plugin {
  return {
    name: 'ct5k-news-dev',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.split('?')[0] !== '/api/news') return next();
        const response = await handleNews(new Request(`http://${req.headers.host}/api/news`, {method: req.method}));
        res.writeHead(response.status, Object.fromEntries(response.headers));
        res.end(await response.text());
      });
    },
  };
}

function advisorDev(env: Record<string, string>): Plugin {
  const handle = createAdvisorHandler({env});
  const translate=createTranslateHandler({env});
  return {
    name: 'ct5k-advisor-dev',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path=req.url?.split('?')[0];if(path!=='/api/m4'&&path!=='/api/translate')return next();
        try {
          const method = req.method ?? 'GET';
          const request = new Request(`http://${req.headers.host}${path}`, {
            method,
            headers: new Headers(Object.entries(req.headers).flatMap(([key, value]) =>
              value === undefined ? [] : [[key, Array.isArray(value) ? value.join(', ') : value]],
            )),
            ...(method === 'GET' || method === 'HEAD' ? {} : {body: Readable.toWeb(req), duplex: 'half'}),
          } as RequestInit);
          const response = await (path==='/api/translate'?translate:handle)(request);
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
  resolve:{alias:{'ct5k-ui':fileURLToPath(new URL('./src/shared/preferences',import.meta.url))}},
  plugins: [uiStringsPlugin(),react({jsxImportSource:'ct5k-ui'}), newsDev(), sheetsDev(), advisorDev(loadEnv(mode, process.cwd(), ['GEMINI_', 'GROQ_', 'OPENROUTER_', 'CLOUDFLARE_']))],
  optimizeDeps: {exclude: ['virtual:ct5k-ui-strings']},
  server: {proxy: {'/api/spi': 'http://127.0.0.1:8783'}},
}));
