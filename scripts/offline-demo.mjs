import {build} from 'vite';
import {mkdtemp,readFile,writeFile,rm,access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const project=fileURLToPath(new URL('../',import.meta.url));
const dest=process.argv[2] ? path.resolve(process.argv[2]) : path.join(project,'open-offline.html');
await access(path.join(project,'dist','index.html'));
const temp=await mkdtemp(path.join(tmpdir(),'gm-offline-'));
try{
 await build({root:project,configFile:false,base:'./',publicDir:'public',build:{outDir:temp,target:'es2022',modulePreload:false,cssCodeSplit:false,rollupOptions:{output:{inlineDynamicImports:true}}}});
 let html=await readFile(path.join(temp,'index.html'),'utf8');
 const style=html.match(/<link rel="stylesheet"[^>]+href="\.\/([^"]+)">/);
 const script=html.match(/<script type="module"[^>]+src="\.\/([^"]+)"><\/script>/);
 if(!style||!script)throw Error('Missing built JS or CSS');
 let css=await readFile(path.join(temp,style[1]),'utf8');
 for(const [whole,font] of css.matchAll(/url\((?:\.\.\/|\/)art\/type\/([\w.-]+\.woff)\)/g)){
   const fontData=await readFile(path.join(project,'public','art','type',font));
   css=css.replace(whole,'url(data:font/woff;base64,'+fontData.toString('base64')+')');
 }
 const js=await readFile(path.join(temp,script[1]),'utf8');
 html=html.replace(style[0],()=>'<style>'+css+'</style>').replace(script[0],()=>'<script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
 await writeFile(dest,html);
 console.log('Offline demo with bundled modules:',path.basename(dest));
}finally{await rm(temp,{recursive:true,force:true})}
