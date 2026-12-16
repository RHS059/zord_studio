// Usage from the model folder: node viewer/build.mjs out/Dino-Megazord.glb out/Zord-Studio.html
import {build} from 'esbuild'
import {readFileSync as read, writeFileSync as write} from 'node:fs'
import {createRequire} from 'node:module'
import {gzipSync} from 'node:zlib'
const require = createRequire(import.meta.url)
const [glb,html] = process.argv.slice(2)
const root = new URL('.', import.meta.url)
const {outputFiles:[bundle]} = await build({entryPoints:[new URL('studio.js',root).pathname], bundle:true, minify:true, write:false, target:'es2022',legalComments:'none'})
const fonts=[['@fontsource/barlow-condensed','barlow-condensed-latin-700-normal.woff2'],['@fontsource-variable/inter','inter-latin-wght-normal.woff2']]
const [h,b] = fonts.map(([pkg,f])=>read(require.resolve(pkg+'/files/'+f)).toString('base64'))
const licenses = [require.resolve('three').replace(/build[/\\]three.cjs$/,'LICENSE'), ...fonts.map(([pkg,f])=>require.resolve(pkg+'/files/'+f).split('files/')[0]+'LICENSE')].map(f=>read(f,'utf8')).join('\n')
const payload = gzipSync(read(glb),{level:8})
const page=read(new URL('index.html',root),'utf8').replace('{{BARLOW}}',h).replace('{{INTER}}',b).replace('{{MODEL}}',()=>payload.toString('base64')).replace('{{CODE}}',()=>('/*\n'+licenses+'\n*/\n'+bundle.text).replace(/<\/script/gi,'<\\/script'))
write(html,page)
console.log('Standalone studio',html,page.length)
