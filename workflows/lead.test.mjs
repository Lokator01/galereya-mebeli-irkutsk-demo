import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {randomUUID,createHash} from 'node:crypto'
import {build} from 'esbuild'
import {openBridge} from './bridge.mjs'
import {normalize} from './validator.mjs'
const txt=async p=>await readFile(new URL(p,import.meta.url),'utf8')
const fixture=JSON.parse(await txt('../fixtures/lead-demo.json'))
const wf=JSON.parse(await txt('./gallery-demo.n8n.json'))
const code=wf.nodes.find(n=>n.type.endsWith('.code')).parameters.jsCode
const runNode=body=>new Function('$input',code)({first:()=>({json:{body}})})[0].json
const js=(await build({stdin:{contents:`export * from './src/lead/model';export * from './src/lead/estimate';export * from './src/core'`,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0].text
const {estimate,sketch,makeCard,makeProject,fitProject,persist,clearCards,savedCount,attachmentCheck,STORAGE_KEY}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}
function fresh(budget=250000,id=randomUUID()){const f=structuredClone(fixture);f.brief.budget_rub=budget;f.request_id=id;f.created_at=new Date().toISOString();return f}
test('estimate breakdown totals, material changes and zero-item room',()=>{
 const p=makeProject('island'),a=estimate(p);assert.equal(a.lines.length,5);assert.equal(a.low,a.lines.reduce((a,b)=>a+b.low,0));assert.equal(a.high,a.lines.reduce((a,b)=>a+b.high,0))
 for(const [k,v] of [['front','oak'],['top','chalk'],['handle','steel']]){const next=structuredClone(p);next.materials[k]=v;assert.notEqual(estimate(next).high,a.high)}
 const p2=structuredClone(p);p2.items.find(i=>i.kind==='island').x+=.2;assert.notEqual(sketch(p2),sketch(p));assert.equal(estimate(p2).high,a.high);p2.items=[];assert.equal(estimate(p2).low,0)
})
test('export correct on all core presets, readonly synthetic contact + invalid budgets rejected',()=>{
 for(const layout of ['straight','corner','u','island','custom']){
  const p=fitProject(makeProject(layout)),brief={name:'Гость А',channel:'Почта',city:'Иркутск',wish:'Продумать хранение',comment:'Без комментария',budget:null,attached:false}
  const c=makeCard(p,brief);assert.deepEqual(normalize(c).card.project_config,p);assert.equal(c.contact_opt_in,false);assert.equal(c.sketch_svg,sketch(p))
  assert.throws(()=>makeCard(p,{...brief,name:'Несуществующий пример'}));for(const budget of [0,-5,1000.5,30000001,NaN])assert.throws(()=>makeCard(p,{...brief,budget}))
 }
})
test('local history: dedupe, retry, conflicts, rate limit, error, reset',()=>{
 const s=storage(),c=fresh();assert.equal(persist(s,c).duplicate,false);assert.equal(persist(s,{...c,request_id:randomUUID()}).duplicate,true);assert.equal(savedCount(s),1)
 assert.throws(()=>persist(s,{...c,brief:{...c.brief,budget_rub:350000}}),/занят/);persist(s,fresh(300000));persist(s,fresh(400000));assert.throws(()=>persist(s,fresh(500000)),/минут/);clearCards(s);assert.equal(savedCount(s),0);s.setItem(STORAGE_KEY,'{');assert.throws(()=>savedCount(s),/повреждены/);clearCards(s)
 assert.throws(()=>persist({...s,setItem(){}},fresh()),/подтвердить/)
})
test('only synthetic fixture attachments: byte count, metadata and hash',async()=>{
 const buf=await readFile(new URL('../fixtures/primer-plana.png',import.meta.url));assert.equal(buf.length,769);assert.equal(attachmentCheck(buf.length,'image/png'),'');assert.ok(attachmentCheck(0,'image/png'));assert.ok(attachmentCheck(262145,'image/png'));assert.ok(attachmentCheck(40,'image/svg+xml'));assert.equal(createHash('sha256').update(buf).digest('hex'),'0e6edf599aeaef6232615575826bcba78317f00c2b1b5524485ecf04ed9f57f7')
})
test('workflow graph and its actual Code node source: accept complete fixture, reject altered contract, estimate, sketch, consent and oversized array',()=>{
 assert.equal(wf.active,false);assert.ok(wf.nodes.every(n=>!n.credentials));for(const [k,v] of Object.entries(wf.connections)){assert.ok(wf.nodes.some(n=>n.name===k));for(const e of v.main.flat())assert.ok(wf.nodes.some(n=>n.name===e.node))}
 const r=runNode(fixture);assert.equal(r.status,200);assert.deepEqual(r.data.row,normalize(fixture).row)
 for(const fn of [x=>x.foo=1,x=>x.request_id='broken',x=>x.estimate.low=9,x=>x.contact_opt_in=true,x=>x.contact.value='other@example.invalid',x=>x.project_config.materials.front='other',x=>x.sketch_svg='',x=>x.attachments[0].url='untrusted',x=>x.project_config.items=Array(91).fill(x.project_config.items[0]),x=>x.brief.wish='invalid']){const f=structuredClone(fixture);fn(f);assert.equal(runNode(f).status,422);assert.throws(()=>normalize(f))}
})
async function runBridge(n8n,fn){
 const s=openBridge({n8nTestURL:n8n});s.listen(0,'127.0.0.1');await once(s,'listening');const url='http://127.0.0.1:'+s.address().port+'/demo/lead';
 const post=(body,headers={})=>fetch(url,{method:'POST',headers:{'content-type':'application/json',...headers},body:typeof body==='string'?body:JSON.stringify(body)})
 try{await fn(post)}finally{await new Promise(r=>s.close(r))}
}
test('real loopback HTTP + SQLite: create, repeat, conflict, privacy, limits',async()=>{
 await runBridge('',async post=>{
 const c=fresh();let r=await post(c);assert.equal(r.status,201);assert.equal((await r.json()).sent,false);r=await post(c);assert.equal(r.status,200);assert.equal((await r.json()).duplicate,true)
 assert.equal((await post({...c,brief:{...c.brief,budget_rub:400000}})).status,409)
 assert.equal((await post(fresh(),{origin:'https://example.invalid'})).status,403);assert.equal((await post('bad')).status,422);assert.equal((await post('{}',{'content-type':'text/plain'})).status,415);assert.equal((await post('a'.repeat(131073))).status,413)
 assert.equal((await post(fresh(350000))).status,201);assert.equal((await post(fresh(450000))).status,201);assert.equal((await post(fresh(550000))).status,429)
 })
})
test('loopback adapter passes card through exported workflow Code; temporary failure can retry same ID',async()=>{
 let fail=true,hits=0;const stub=createServer(async(q,r)=>{if(q.url!=='/webhook-test/gallery-demo-fixture'){r.writeHead(404).end();return}
 hits++;if(fail){r.writeHead(503).end();return}let s='';for await(const b of q)s+=b;const out=runNode(JSON.parse(s));r.writeHead(out.status,{'content-type':'application/json'}).end(JSON.stringify(out.data))});stub.listen(0,'127.0.0.1');await once(stub,'listening')
 try{await runBridge('http://127.0.0.1:'+stub.address().port+'/webhook-test/gallery-demo-fixture',async post=>{const c=fresh();assert.equal((await post(c)).status,502);fail=false;const r=await post(c);assert.equal(r.status,201);assert.equal((await r.json()).mode,'n8n-test');assert.equal((await post(c)).status,200);assert.equal(hits,2)})}finally{await new Promise(r=>stub.close(r))}
 assert.throws(()=>openBridge({n8nTestURL:'https://example.invalid/webhook/prod'}))
})


test('new finishes and flush-front fridge also survive the compiled local workflow',()=>{
 const p=fitProject(makeProject('corner')),f=p.items.find(i=>i.kind==='fridge')
 const before=estimate(p).high;f.installation='integrated'
 assert.ok(estimate(p).high>before)
 Object.assign(p.materials,{front:'aubergine',top:'granite',floor:'limestone',wall:'sage'})
 const brief={name:'Гость А',channel:'Почта',city:'Иркутск',wish:'Продумать хранение',comment:'Без комментария',budget:null,attached:false}
 const c=makeCard(p,brief);assert.deepEqual(normalize(c).card.project_config,p);assert.equal(runNode(c).status,200)
 const bad=structuredClone(c);bad.project_config.items.find(i=>i.kind==='table').installation='integrated';assert.equal(runNode(bad).status,422)
})

test('corner basin counted once; angled upper shape and basin flag agree across saved sketch and workflow',()=>{
 const p=fitProject(makeProject('corner')),old=estimate(p)
 p.items.find(i=>i.kind==='sink').kind='base';Object.assign(p.items.find(i=>i.kind==='cornerBase'),{cornerSink:true,sinkShape:'round'})
 assert.equal(estimate(p).high,old.high);assert.equal(estimate(p).low,old.low)
 const brief={name:'Гость А',channel:'Почта',city:'Иркутск',wish:'Продумать хранение',comment:'Без комментария',budget:null,attached:false}
 const c=makeCard(p,brief)
 assert.match(c.sketch_svg,/<polygon/)
 assert.deepEqual(normalize(c).card.project_config,p)
 assert.match(runNode(c).data.notification_preview,/Угловая мойка.*круглая чаша/)
 const invalid=structuredClone(c);invalid.project_config.items.find(i=>i.kind==='table').cornerSink=true
 assert.equal(runNode(invalid).status,422)
})

test('soft-close choice changes both quoted bounds by the labelled demo surcharge; signed-off schema survives export and recompilation',()=>{
 const p=fitProject(makeProject('u')),brief={name:'Гость А',channel:'Почта',city:'Иркутск',wish:'Продумать хранение',comment:'Без комментария',budget:null,attached:false}
 const n=p.items.filter(i=>['base','cornerBase','upper','tall','sink','oven','island'].includes(i.kind)||i.kind==='microwave'&&i.h>=.57).length,enabled=makeCard(p,brief)
 p.softClose=false;const off=makeCard(p,brief)
 assert.equal(enabled.estimate.low-off.estimate.low,n*1000);assert.equal(enabled.estimate.high-off.estimate.high,n*1000)
 for(const c of [off,enabled])assert.equal(runNode(c).data.row.soft_close,c.project_config.softClose)
 const changed=structuredClone(off);changed.project_config.softClose=true;assert.equal(runNode(changed).status,422)
})
