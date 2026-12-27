// Keep a classic single-script output for file:// and the headset loopback server.
import {writeFileSync,readdirSync,readFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {Script} from 'node:vm'
import {build} from 'esbuild'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const scenes={
 name:'discover-scenes',
 setup(builder){
  builder.onResolve({filter:/^atlas:scenes$/},()=>({path:'scenes',namespace:'atlas'}))
  builder.onLoad({filter:/.*/,namespace:'atlas'},()=>{
   const files=readdirSync('src/features',{recursive:true}).map(f=>f.replaceAll('\\','/'))
    .filter(f=>/^[^/]+\/scenes\/[^/]+\.mjs$/.test(f)).sort()
   const imports=files.map((f,i)=>'import scene'+i+' from '+JSON.stringify('./'+f))
   imports.push('export const sceneDefinitions=['+files.map((_,i)=>'scene'+i).join(',')+']')
   return {contents:imports.join('\n'),resolveDir:'src/features'}
  })
 }
}
const result=await build({
 entryPoints:['src/main.js'],plugins:[scenes],bundle:true,format:'esm',
 target:'es2022',treeShaking:false,write:false,charset:'utf8'
})
const bundle="// Generated from src/ by node build.mjs.\n'use strict';\n"+result.outputFiles[0].text
new Script(bundle)
writeFileSync('assets/app.js',bundle)

// Keep the encoded files outside assets so HTTP and Android never pay for them.
const images={}
for(const file of readdirSync('assets').filter(f=>/\.(jpg|png)$/.test(f)).sort()){
 const mime=file.endsWith('.png')?'image/png':'image/jpeg'
 images[file]='data:'+mime+';base64,'+readFileSync('assets/'+file,'base64')
}
const pack='window.atlasImages='+JSON.stringify(images)+';'
mkdirSync('offline',{recursive:true})
writeFileSync('offline/textures.js',pack)
if(process.argv.includes('--standalone')){
 const html=readFileSync('assets/index.html','utf8')
 const inline=code=>'<script>'+code.replace(/<\/script/gi,'<\\/script')+'\n</script>'
 const page=html.replace('<script src="three.js"></script>',()=>inline(readFileSync('assets/three.js','utf8')))
  .replace('<script src="app.js"></script>',()=>inline(pack)+inline(bundle))
 const credits=['CREDITS.txt','LICENSE'].map(file=>readFileSync('assets/'+file,'utf8')).join('\n')
 writeFileSync('offline/Orbital-Atlas.html',page+'\n<!--\n'+credits.replaceAll('--','- -')+'\n-->')
}
