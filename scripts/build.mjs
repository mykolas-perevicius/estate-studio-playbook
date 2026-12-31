import {build,transform} from 'esbuild';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
// Baked Cedar thumbnails use the viewer's own eight sample cuts. Generating
// these during playback would invalidate the sun shadow for each thumbnail.
const previews=await Promise.all(Array.from({length:8},async(_,i)=>
 'data:image/webp;base64,'+(await readFile('art/cuts/'+i+'.webp')).toString('base64')));
const opening=await Promise.all(Array.from({length:4},async(_,i)=>
 'data:image/avif;base64,'+(await readFile('art/tour/'+i+'.avif')).toString('base64')));
const portrait='data:image/avif;base64,'+(await readFile('art/tour/portrait.avif')).toString('base64');
const result=await build({define:{CEDAR_PORTRAIT:JSON.stringify(portrait),CEDAR_PREVIEWS:JSON.stringify(previews),CEDAR_OPENING:JSON.stringify(opening)},entryPoints:['src/main.js'],bundle:true,write:false,minify:true,format:'iife',target:'es2020',legalComments:'inline'});
const read=path=>readFile(path,'utf8');
const html=await read('src/page.html');
const css=(await transform(await read('src/style.css')+await read('src/compare.css')+await read('src/phone.css')+await read('src/fit.css'),{loader:'css',minify:true})).code;
const code=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const license=await read('node_modules/three/LICENSE');
const file=html.replace('<!-- styles -->',()=>'<style>'+css+'</style>').replace('<!-- app -->',()=>'<script>/*!\\n'.replace('\\n','\n')+license+'*/\n'+code+'</script>');
if(!file.includes('data-source="demo"')||file.includes('<!-- app -->'))throw Error('Incomplete page');
await mkdir('dist',{recursive:true});
await writeFile('dist/index.html',file);
await writeFile('dist/THIRD-PARTY.txt',license);
console.log('Estate Studio · '+Math.round(Buffer.byteLength(file)/1024)+' KB · '+createHash('sha256').update(file).digest('hex'));
