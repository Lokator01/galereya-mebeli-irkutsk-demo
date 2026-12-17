import http from 'node:http';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const dist=fileURLToPath(new URL('../dist/',import.meta.url));
try { await fs.access(path.join(dist,'index.html')); }
catch { console.error('Нет папки dist. Соберите проект: npm ci && npm run build'); process.exit(1); }
const root=await fs.realpath(dist);
const port= Number(process.env.GM_PREVIEW_PORT || 8070);
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Robots-Tag','noindex, nofollow');
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return}
  try {
    let name=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
    if(name==='/'||name.endsWith('/')) name+='index.html';
    const candidate=await fs.realpath(path.join(root,name));
    if(!candidate.startsWith(root+path.sep))throw Error('outside');
    const info=await fs.stat(candidate);if(!info.isFile())throw Error('not a file');
    res.writeHead(200,{'Content-Type':MIME[path.extname(candidate)]??'application/octet-stream','Content-Length':info.size});
    if(req.method==='HEAD'){res.end();return}
    const stream=createReadStream(candidate);stream.on('error',()=>res.destroy());stream.pipe(res);
  }catch{res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('Файл не найден')}
});
server.listen(port,'127.0.0.1',()=>console.log('Демо доступно локально: http://127.0.0.1:'+port+'/\nДля выхода: Ctrl+C'));
