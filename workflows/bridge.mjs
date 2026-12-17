/** Optional local QA bridge. No public backend and no real channels. Requires Node >=22.13. */
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {normalize} from './validator.mjs';
export const MAX_BYTES=131072;
export function openBridge({database=':memory:',n8nTestURL='',clock=Date.now}={}){
 let target=null;if(n8nTestURL){target=new URL(n8nTestURL);if(target.protocol!=='http:'||target.hostname!=='127.0.0.1'||target.pathname!=='/webhook-test/gallery-demo-fixture'||target.username||target.password||target.search||target.hash)throw Error('Use only the loopback /webhook-test/gallery-demo-fixture URL.')}
 const db=new DatabaseSync(database);db.exec('CREATE TABLE IF NOT EXISTS demo(request_id TEXT PRIMARY KEY, digest TEXT NOT NULL, received INTEGER NOT NULL, response TEXT NOT NULL)');
 const get=db.prepare('SELECT digest,response FROM demo WHERE request_id=?');
 const add=db.prepare('INSERT INTO demo(request_id,digest,received,response) VALUES(?,?,?,?)');
 const count=db.prepare('SELECT count(*) AS n FROM demo WHERE received>?');
 const expire=db.prepare('DELETE FROM demo WHERE received<?');
 const pending=new Set();let recent=[];
 const server=createServer(async(req,res)=>{
  const reply=(status,data)=>{if(!res.headersSent&&!res.destroyed){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(JSON.stringify(data))}}
  if(!/^127\.0\.0\.1(?::\d+)?$/.test(req.headers.host??'')||req.headers.origin){reply(403,{error:'loopback_cli_only'});return}
  if(req.method!=='POST'||req.url!=='/demo/lead'){reply(404,{error:'not_found'});return}
  if(req.headers['content-type']?.split(';')[0]!=='application/json'){reply(415,{error:'json_required'});return}
  if(Number(req.headers['content-length']??0)>MAX_BYTES){reply(413,{error:'too_large'});return}
  const now=clock();recent=recent.filter(t=>t>now-60_000);if(recent.length>=30){reply(429,{error:'request_limit'});return}recent.push(now);
  let id;
  try{
   let length=0;const chunks=[];for await(const data of req){length+=data.length;if(length>MAX_BYTES){reply(413,{error:'too_large'});return}chunks.push(data)}
   let record;try{record=normalize(JSON.parse(Buffer.concat(chunks).toString('utf8')))}catch{reply(422,{error:'invalid_demo_card'});return}
   const card=record.card,hash=createHash('sha256').update(JSON.stringify(card)).digest('hex');
   expire.run(now-86400_000);
   const prior=get.get(card.request_id);
   if(prior){reply(prior.digest===hash?200:409,prior.digest===hash?{...JSON.parse(prior.response),duplicate:true}:{error:'id_conflict'});return}
   if(pending.has(card.request_id)){reply(409,{error:'in_progress_retry'});return}
   if(Number(count.get(now-60_000).n)+pending.size>=3){reply(429,{error:'save_limit'});return}
   id=card.request_id;pending.add(id);
   let path='local',preview={demo:true,row:record.row,notification_preview:record.notification_preview};
   if(target){
    let result=null;try{
     const r=await fetch(target,{method:'POST',headers:{'content-type':'application/json'},redirect:'error',signal:AbortSignal.timeout(6000),body:JSON.stringify(card)});
     if(r.ok){const answer=await r.json();if(answer?.demo===true&&answer?.row?.request_id===card.request_id&&answer.notification_preview===preview.notification_preview)result=answer}
    }catch{}
    if(!result){reply(502,{error:'test_workflow_unavailable_retry_same_id'});return}
    path='n8n-test'
   }
   const data={...preview,mode:path,sent:false};add.run(id,hash,now,JSON.stringify(data));reply(201,{...data,duplicate:false})
  }catch{reply(500,{error:'local_save_failed'})}finally{if(id)pending.delete(id)}
 });
 server.requestTimeout=10_000;server.headersTimeout=8_000;
 server.once('close',()=>db.close());return server;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const port=Number(process.env.PORT??8461);const server=openBridge({database:process.env.DEMO_DB||':memory:',n8nTestURL:process.env.N8N_TEST_URL??''});
 server.listen(port,'127.0.0.1',()=>console.log('Демо-мост: http://127.0.0.1:'+port+'/demo/lead — только синтетические карточки.'))
}
