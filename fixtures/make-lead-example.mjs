// Regenerate synthetic fixture; no real contact, address, image, account or credential.
import {build} from 'esbuild';
import {writeFile} from 'node:fs/promises';
const js=(await build({stdin:{contents:`import {makeCard} from './src/lead/model';import {makeProject,fitProject} from './src/core';export const fixture=makeCard(fitProject(makeProject('island')),{name:'Гость А',channel:'Почта',city:'Иркутск',reference:'Кухня с островом',wish:'Продумать хранение',comment:'Без комментария',budget:250000,attached:true},'8af29ed8-7cb4-4c12-90f4-6229401139be','2026-12-17T00:00:00.000Z');`,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0].text
const {fixture}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
await writeFile('fixtures/lead-demo.json',JSON.stringify(fixture,null,2)+'\n');

