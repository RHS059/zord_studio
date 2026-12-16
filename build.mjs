import { gzipSync } from 'node:zlib'
import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,statSync,readdirSync,unlinkSync} from 'node:fs'
const hash=buf=>createHash('sha256').update(buf).digest('hex').slice(0,16)
const read=f=>readFileSync(f,'utf8')
const catalog=JSON.parse(read('src/scene-index.json'))
const sizes=catalog.packs.map(p=>statSync('dist/models/'+p).size)
const result=await build({entryPoints:['src/main.js'],bundle:true,write:false,format:'iife',minify:true,legalComments:'inline',define:{__PACK_SIZES__:JSON.stringify(sizes)}})
const app=Buffer.concat([Buffer.from(read('src/families.js')+';\n'),result.outputFiles[0].contents])
function stageFiles(prefix){
 const parts=readdirSync('dist').filter(f=>f.startsWith(prefix+'-')&&f.endsWith('.bin')).sort((a,b)=>Number(a.split('-')[1])-Number(b.split('-')[1]))
 if(!parts.length || parts.some((name,i)=>name!==prefix+'-'+i+'-'+hash(readFileSync('dist/'+name))+'.bin'))throw Error('Check the ordered '+prefix+' parts')
 return parts.join(' ./')
}
const audio=['music','rock','amen','effects'].map(key=>{
 const bytes=readFileSync('audio/'+key+'.mp3')
 return {key,bytes,file:'score-'+hash(bytes)+'.mp3'}
})
const appName='viewer-'+hash(app)+'.js'
const trexCode=await build({entryPoints:['src/trex.js'],bundle:true,write:false,format:'iife',minify:true,legalComments:'inline',loader:{'.glb':'binary'}})
const trexBytes=gzipSync(read('src/trex.html').replace('__CODE__',()=>trexCode.outputFiles[0].text.replaceAll('</script','<\\/script')))
const trexFile='trex-0-'+hash(trexBytes)+'.bin'
writeFileSync('dist/'+trexFile,trexBytes)
for(const f of readdirSync('dist'))if(/^trex-0-[0-9a-f]{16}\.bin$/.test(f)&&f!==trexFile)unlinkSync('dist/'+f)
let html=read('src/template.html').replace('__TREX_FILE__',stageFiles('trex')).replace('__STUDIO_FILE__',stageFiles('studio')).replace('__DRAGONZORD_FILE__',stageFiles('dragonzord')).replace('__SPECIAL_FILE__',stageFiles('special')).replace('__HANDS_FILE__',stageFiles('hands')).replace('__HIPS_FILE__',stageFiles('hips')).replace('__APP__',appName).replace('__HOSTED_CSS__',read('src/hosted.css'))
for(const {key,file} of audio)html=html.replace('__'+key.toUpperCase()+'__',file)
for(const [k,f] of Object.entries({INTER:'@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',BARLOW:'@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2'}))html=html.replace('__'+k+'__',readFileSync('node_modules/'+f).toString('base64'))
for(const mod of ['three','@fontsource-variable/inter','@fontsource/barlow-condensed'])html+='\n<!-- '+mod+'\n'+read('node_modules/'+mod+'/LICENSE').replaceAll('--','- -')+' -->\n'
const revision=hash(html)
html=html.replace('__REVISION__',revision)
if(/__[A-Z_]+__/.test(html)) throw Error('Missing build substitution')
writeFileSync('dist/'+appName,app)
for(const {file,bytes} of audio)writeFileSync('dist/'+file,bytes)
writeFileSync('dist/index.html',html)
writeFileSync('dist/release.json',JSON.stringify({revision}))
for(const f of readdirSync('dist'))if(/^(viewer|score)-[0-9a-f]{16}\.(mp3|js)$/.test(f)&&f!==appName&&!audio.some(a=>a.file===f))unlinkSync('dist/'+f)
console.log('Ninja Viewer',revision,appName,...audio.map(a=>a.file))
