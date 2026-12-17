// Run from the repository root AFTER npm ci. Transitive esbuild comes with the pinned Vite release.
import {build} from 'esbuild';
import {writeFile} from 'node:fs/promises';
const compile=async(format,more)=> (await build({entryPoints:['workflows/validate.ts'],write:false,bundle:true,platform:'neutral',target:'es2022',format,minify:true,...more})).outputFiles[0].text
const bundled=await compile('iife',{globalName:'GMContract'});
await writeFile('workflows/validator.mjs',await compile('esm',{}));
const flow={name:'Галерея Мебели · тестовая карточка (без отправки)',active:false,settings:{executionOrder:'v1',saveDataSuccessExecution:'none',saveDataErrorExecution:'none',saveManualExecutions:false},nodes:[
 {name:'Только тестовый вход',id:'6e922332-d8f6-4b16-9755-f6bb62de9f9e',type:'n8n-nodes-base.webhook',typeVersion:2,position:[0,0],webhookId:'c46b341a-2d97-4ce8-84cf-c5860156848b',parameters:{httpMethod:'POST',path:'gallery-demo-fixture',responseMode:'responseNode',options:{}}},
 {name:'Проверить и собрать карточку',id:'238f5fa4-adf6-402d-9f4f-6347efe5797d',type:'n8n-nodes-base.code',typeVersion:2,position:[270,0],parameters:{jsCode:bundled+'\ntry {const body=$input.first().json.body; if(JSON.stringify(body).length>131072)throw Error("size"); const out=GMContract.normalize(body); return [{json:{status:200,data:{demo:true, row:out.row, notification_preview:out.notification_preview}}}];} catch {return [{json:{status:422,data:{error:"invalid_demo_card"}}}];}'}},
 {name:'Вернуть эскиз строки и уведомления',id:'6dbb3607-a7fe-4164-ae8e-c40d41e15cd3',type:'n8n-nodes-base.respondToWebhook',typeVersion:1.4,position:[540,0],parameters:{respondWith:'json',responseBody:'={{ $json.data }}',options:{responseCode:'={{ $json.status }}'}}}
 ],connections:{'Только тестовый вход':{main:[[{node:'Проверить и собрать карточку',type:'main',index:0}]]},'Проверить и собрать карточку':{main:[[{node:'Вернуть эскиз строки и уведомления',type:'main',index:0}]]}},pinData:{},tags:[]}
await writeFile('workflows/gallery-demo.n8n.json',JSON.stringify(flow,null,2)+'\n');

