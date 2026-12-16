import {build} from 'esbuild'
import {filmRoute} from './src/reels.js'
import {bindFalcon} from './src/falcon.js'
import {Group,Vector3,Box3} from 'three'
import {renderAsset} from './authoring/views/buffers.js'
import {specialAsset} from './authoring/views/Special/stock.js'
import {augmentCompanions} from './src/companion.js'
import {createAssembly,modes} from './authoring/views/Special/assembly.js'
import {readFileSync,statSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {inflateSync} from 'node:zlib'
const read=f=>readFileSync(f,'utf8')
const catalog=JSON.parse(read('src/scene-index.json'))
const sizes=catalog.packs.map(p=>statSync('dist/models/'+p).size)
const result=await build({entryPoints:['src/hosted.js'],bundle:true,write:false,format:'iife',globalName:'host',define:{__PACK_SIZES__:JSON.stringify(sizes)}})
const page=read('dist/index.html')
// Re-bundle the tested source to prove that this build really uses that
// edition switcher, soundtrack controller, model layout and choreography.
const viewer=await build({entryPoints:['src/main.js'],bundle:true,write:false,format:'iife',minify:true,legalComments:'inline',define:{__PACK_SIZES__:JSON.stringify(sizes)}})
const app=Buffer.concat([Buffer.from(read('src/families.js')+';\n'),viewer.outputFiles[0].contents])
const short=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,16)
const grouped='viewer-'+short(app)+'.js'
assert(page.includes('./'+grouped))
assert(readFileSync('dist/'+grouped).equals(app))
assert.equal(page.match(/<audio\b/g)?.length,1)
for(const field of ['music','rock','amen','effects']){
 const name='audio/'+field+'.mp3'
 const audio=readFileSync(name),file='score-'+short(audio)+'.mp3'
 assert(page.includes('data-'+field+'="./'+file+'"'))
 assert(readFileSync('dist/'+file).equals(audio))
}
const entry=read('src/main.js')
const selectFilm=entry.slice(entry.indexOf('let edition=['),entry.indexOf(',busy=false',entry.indexOf('let edition=[')))
const cinematic=entry.match(/if\((\/\^#watch[^\n]+?)\)await screen\(/)?.[1]
assert(cinematic)
for(const suffix of ['','-ninja','-falcon','-thunder','-tiger','-mega-tiger','-mastodon','-mastodon-cannons'])for(const [style,edition] of [['','Modern'],['-modern','Modern'],['-classic','Classic'],['-enamel','Enamel']]){
 const hash='#watch'+suffix+style
 assert.equal(runInNewContext(selectFilm+';edition',{location:{hash}}),edition)
 assert.equal(runInNewContext(cinematic,{location:{hash}}),true)
 assert.equal(filmRoute(hash),suffix.slice(1)||'ninja',hash)
 assert.equal(filmRoute(hash.replace('#watch','#film')),suffix.slice(1)||'ninja',hash)
}
console.log('Verified bundled app, three music stems, the effects sprite and all film edition routes.')
const current=JSON.parse(read('dist/release.json')).revision
assert(page.includes('name="revision" content="'+current+'"'))
let next=current,visit=null,timer,shown
const requests=new Set(),nodes={}
for(const name of ['update','fetchProgress','fetchText','later','refresh']) {
 assert(page.includes('id="'+name+'"'))
 nodes[name]={hidden:true}
}
const stub={
 Blob,Request,Headers,TextDecoder,TextEncoder,AbortController,AbortSignal,console,
 self:{URL},performance,queueMicrotask,setTimeout,clearTimeout,
 createImageBitmap:async blob=>{assert(blob.size>0);return {width:1,height:1,close(){}}},

 document:{getElementById:id=>nodes[id],querySelector:q=>({content:current}),addEventListener:(e,f)=>{if(e==='visibilitychange')shown=f}},
 window:{addEventListener(){}},navigator:{onLine:true,userAgent:'Chromium'},location:{href:'https://viewer.test/#falcon',replace:u=>visit=u.toString()},
 setInterval:(fn,ms)=>{assert.equal(ms,45000);timer=fn},URL,TransformStream,Response,DecompressionStream,
 fetch:async p=>{
  if(String(p).startsWith('blob:'))return fetch(p)
  if(p.startsWith('./release.json?'))return Response.json({revision:next})
  assert(!requests.has(p),'duplicate model fetch '+p)
  requests.add(p)
  return new Response(readFileSync('dist/'+p))
 }
}
runInNewContext(result.outputFiles[0].text,stub)
const api=stub.host
assert.deepEqual(Object.keys(api).sort(),['loadScene','watchRelease'])
const safeViewer=(name,code)=>{
 const prohibited=/GLTFExporter|\.download\s*=|\bdownload[\s=]|\bSave (?:GLB|pose|model)|\bexport (?:GLB|pose|model)|showSaveFilePicker|\.(?:glb|fbx|blend|zip)(?=[#`'\"\s])|sourceMappingURL|window\.(?:model|scene|rig|exportModel|saveModel|unpack)\s*=/i
 const match=prohibited.exec(code)
 assert(!match,name+' exposed '+(match?code.slice(match.index-32,match.index+62):''))
}
safeViewer('host',page+'\n'+app.toString())
const shipped=new Set(['index.html','release.json','mark.svg',grouped,...catalog.packs.map(x=>'models/'+x)])
// Generation 2 is a lazy model bank, never an additional download control.
// Check the unpacked, approved rig, not just a URL or a similarly named file.
const secondBear='models/bear-gen2-236f5ac16064.bin'
const bearBytes=inflateSync(readFileSync('dist/'+secondBear))
assert.equal(createHash('sha256').update(bearBytes).digest('hex'),'236f5ac1606428fba1b3125e6d948295a467359dc8d91133519e2b9790594ec4')
assert(app.includes(secondBear),'compiled viewer does not reference the Gen 2 bank')
assert.equal(bearBytes.readUInt32LE(8),bearBytes.length)
const gen2=JSON.parse(bearBytes.toString('utf8',20,20+bearBytes.readUInt32LE(12)))
assert.equal(gen2.skins.length,1)
assert.equal(gen2.skins[0].joints.length,18)
assert.equal(gen2.nodes.filter(n=>n.mesh!==undefined&&n.skin===0).length,436)
assert.equal(gen2.animations.length,1)
shipped.add(secondBear)
console.log('Verified the on-demand Gen 2 Bear, face revision 02 and its 18-joint rig.')
for(const file of page.matchAll(/data-(?:music|rock|amen|effects)="\.\/(score-[\da-f]+\.mp3)"/g))shipped.add(file[1])
// Lazy assets referenced inside the compiled viewer instead of in the host HTML.
for(const [,asset] of app.toString().matchAll(/"(?:\.\/(?:models\/)?)?((?:bear-gen2|call-[a-z]+)-[a-f0-9]{12}\.bin|ninja-[a-z]+-[a-f0-9]{12}\.mp3)"/g)){
 shipped.add(asset.endsWith('.bin')?'models/'+asset:asset)
}
assert(page.includes('id="dockFalcon"'))
assert(page.includes('data-dino="mastodon"'))
for(const id of ['mastSolo','mastJoined','mastAnimal','mastArms','mastCannons','mastCurl'])assert(page.includes('id="'+id+'"'),id)
for(const choice of ['mastodon','mastodon-cannons'])assert(page.includes('<option value="'+choice+'"'),choice)
const editions={Classic:{pose:'poseAsset'},Modern:{pose:'modernPose'},Enamel:{pose:'enamelPose'}}
const loadRig=runInNewContext('('+entry.slice(entry.indexOf('async function loadRig('),entry.indexOf(' function assignAnimation('))+')',{editions,loadScene:api.loadScene,prepare(){}})
for(const finish of [['modernAsset','modernPose','falconModern'],['asset','poseAsset','falconClassic'],['enamelAsset','enamelPose','falconEnamel']]){
 const [body,,falcon]=await Promise.all(finish.map(async k=>{
  const {scene,animations}=await api.loadScene(k)
  assert.ok(scene.children.length,k)
  let triangles=0
  scene.traverse(o=>{
   if(o.isMesh)triangles+=(o.geometry.index||o.geometry.attributes.position).count/3
  })
  assert(triangles>0,k)
  if(k.startsWith('falcon')){
   const rig=bindFalcon({},scene)
   assert.equal(rig.moves.length,5)
   assert.equal(rig.ornaments.length,8)
   assert.equal(rig.moves.find(s=>s.id==='falconTips').items.length,4)
   for(const stance of ['Flight','Forward','Folded','Call','Raptor','Swoop','Docked']){
    rig.apply(stance)
    assert(rig.body.matrixWorld.elements.every(Number.isFinite))
   }
   for(const {id,items,a,b} of rig.moves){
    for(let x=0;x<=100;x+=5){
     rig.apply(a,{[id]:x})
     for(const joint of items){
      assert(joint.o.matrixWorld.elements.every(Number.isFinite),k+' '+id)
      if(x===100)assert(joint.o.position.distanceTo(joint.states[b].p)<1e-6)
      if(x===25&&id==='falconTips'){
       assert(joint.o.position.distanceTo(joint.states[b].p)<1e-6)
       assert(joint.o.quaternion.angleTo(joint.states[a].q)<1e-5)
      }
     }
    }
   }
  }else if(k.toLowerCase().includes('pose')){
   const config=Object.values(editions).find(e=>e.pose===k)
   const loaded=await loadRig(config)
   const {presets,controls}=loaded.getObjectByName('Rig').userData.pose
   const stride=presets.find(p=>p.name==='Stride').values
   assert.deepEqual([stride.legR,stride.kneeR,stride.thighR??0],config===editions.Classic?[30,85,-8]:[-15,26,0])
   for(const name of ['legR','kneeR','thighR']){
    const c=controls.find(item=>item.key===name)
    assert(c.min<=(stride[name]??0)&&(stride[name]??0)<=c.max)
   }
  }else assert(animations.length&&scene.getObjectByName('Ape'),k)
  return scene
 }))
 assert.equal(nodes.fetchProgress.value,1)
 // Run both button states with the production meshes and event handler.
 const edition=finish[2].slice(6),rig=bindFalcon(body,falcon),scene=new Group()
 const button={setAttribute(_,v){this.pressed=v},querySelector:()=>({})}
 const skip=()=>{}
 const handlers=entry.slice(entry.indexOf(' const dockButton='),entry.indexOf(' const inspectHand='))
 const dock=runInNewContext(handlers+';dockButton.onclick',{
  editions:{[edition]:{falcon:rig}},edition,model:body,scene,V:Vector3,
  $:()=>button,busy:false,selected:0,posing:false,cinematic:false,
  dirty:false,toggle:skip,rotate:skip,follow:skip,fit:skip,seek:t=>assert.equal(t,1),
  renderer:{shadowMap:{}},measure:()=>({poly:1})
 })
 for(let i=0;i<2;i++){
  rig.ornaments[0].o.visible=false
  dock()
  const back=body.getObjectByName('Bear')
  assert.equal(button.pressed,'true')
  assert(rig.root.parent===back&&rig.root.visible&&rig.ornaments.every(j=>j.o.visible))
  const contact=back.worldToLocal(rig.body.localToWorld(new Vector3(0,-.734,.387)))
  assert(contact.distanceTo(new Vector3(0,.046,edition==='Classic'?-1.058:-1.049))<.00001)
  dock()
  assert.equal(button.pressed,'false')
  assert(rig.root.parent===scene&&!rig.root.visible)
 }
}
assert.equal(requests.size,catalog.packs.length)
api.watchRelease()
await new Promise(resolve=>setImmediate(resolve))
assert(nodes.update.hidden)
next='0102030405060708'
await timer()
assert(!nodes.update.hidden)
assert.equal(visit,null)
nodes.later.onclick()
await shown()
assert(nodes.update.hidden)
next='1112131415161718'
await shown()
assert(!nodes.update.hidden)
assert.equal(visit,null)
nodes.refresh.onclick()
assert.equal(visit,'https://viewer.test/?v='+next+'#falcon')
console.log('Loaded nine scene graphs,',requests.size,'shared fetches, and update prompt, defer and reload behavior.')

// Decode the same content-hashed parts used by the host and verify every rendering view.
const families=read('src/families.js')
const routes=runInNewContext(families.slice(families.indexOf('const dragonViews'),families.indexOf('let chosen'))+';({family,external,bundle})')
const deepLinks=['firebird','unicorn','griffin','lion','thunder-helmet','warrior','dragon','dragon-flight','dragon-eyes','warrior-face','warrior-profile','warrior-neck','warrior-hinge','warrior-stance','warrior-strike']
for(const route of deepLinks){
 assert.equal(routes.family(route),'thunder')
 assert.equal(routes.bundle(route),'studio')
}
assert.equal(routes.family('mega-tiger'),'tiger')
assert.equal(routes.family('tiger-profile'),'tiger')
assert.equal(routes.bundle('tiger-profile'),'studio')
assert.equal(routes.family('dragonzord-jaw'),'dragonzord')
assert.equal(routes.bundle('dragonzord-jaw'),'dragonzord')
for(const route of ['ninja','falcon','film'])assert(!routes.external(route))
for(const route of ['mastodon','mastodon-arms','mastodon-cannons','ninja-arms','ninja-cannons']){
 assert(!routes.external(route),route)
 assert.equal(routes.family(route),'mastodon')
}
const reader=families.slice(families.indexOf('async function readStudio'),families.indexOf('function send()'))
function embedded(html,id){
 const script=html.match(new RegExp('<script id="'+id+'"[^>]*>([^<]+)</script>'))
 assert(script,'Missing embedded '+id)
 return script[1]
}
// Decode the packed geometry with the same loaders and donor upgrades as
// the public stages. Ignore only image decoding in this headless process.
globalThis.self=globalThis
globalThis.createImageBitmap=async blob=>{assert(blob.size>0);return {width:1,height:1,close(){}}}
const countTriangles=o=>(o.geometry.index||o.geometry.attributes.position).count/3
const birdInventory=new Map()
function verifyFirebird(root,edition,label){
 const inventory=[]
 root.traverse(o=>{
  if(o.isMesh&&(o.parent.name==='Firebird'||o.parent.name.startsWith('Firebird_•_'))){
   const {position,normal}=o.geometry.attributes
   assert(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite),label)
   // Texture consolidation can append a Blender duplicate suffix.
   // The Mega Tiger hinge is 0.081 units wider. The beak, tail and
   // tips still need exactly the same new castings in every assembly.
   const rigid=edition!=='Classic'&&/beak|tail_fork|outer_foil/.test(o.parent.name)
   inventory.push([o.parent.name,o.material.name.replace(/\.\d{3}$/,''),countTriangles(o),rigid?short(position.array):''])
  }
 })
 assert(inventory.length>0,label+' missing Firebird')
 assert.equal(inventory.some(([,name])=>name.includes('Thunder alloy')),edition!=='Classic',label+' incorrect Firebird finish')
 inventory.sort()
 if(!birdInventory.has(edition))birdInventory.set(edition,inventory)
 assert.deepEqual(inventory,birdInventory.get(edition),label+' inconsistent Firebird donor')
}
for(const name of ['studio','dragonzord','hands','hips','special','trex']){
 const url=page.match(new RegExp('id="'+name+'Bundle" data-url="([^"]+)"'))[1]
 for(const path of url.trim().split(/\s+/))shipped.add(path.replace(/^\.\//,''))
 const source={dataset:{url}}
 const html=await runInNewContext(reader+';readStudio(source)', {source,fetch:stub.fetch,Blob,Response,Uint8Array,DecompressionStream,TextDecoder,atob})
 safeViewer(name,html)
 if(name==='trex'){
  assert.equal(routes.bundle(name),name)
  assert(page.includes('data-dino="trex"'))
  for(const item of ['Downtown avenue','Storm ceiling'])assert(html.includes(item))
  for(const id of ['jaw','tail','knees','elbows','side','ink','reset','scene','combine','fold','foldAmount','transport','play','reverse','progress','phase','solo'])assert(html.includes('id="'+id+'"'))
  for(const suffix of ['','-a','-b']){
  const sourceBytes=readFileSync('src/trex'+suffix+'.glb')
  assert(html.includes(sourceBytes.toString('base64')))
  const gltf=JSON.parse(sourceBytes.subarray(20,20+sourceBytes.readUInt32LE(12)))
  for(const pin of ['Master.Knee.L','Master.Knee.R','Master.Elbow.L','Master.Elbow.R','Mandible','Tail.08'])assert(gltf.nodes.some(n=>n.name===pin))
  }
  console.log('Verified three T-Rex packed assets, controls and master pins.')
  continue
 }
 for(const item of ['Switch to studio background','Downtown avenue','Storm ceiling'])
  assert.equal(html.includes(item),!['hands','hips'].includes(name),name+' backdrop '+item)
 if(name==='special'){
  assert.equal(routes.bundle(name),name)
  assert(page.includes('data-zord="special"'))
  assert(html.includes('activeZord')&&html.includes('special')&&html.includes('</html>'))
  const thumbs=JSON.parse(embedded(html,'thumbs'))
  assert.equal(modes.length,13)
  for(const {id} of modes)assert.equal(routes.bundle('special-'+id),'special')
  for(const id of ['falcon',...modes.map(m=>m.id)])assert(thumbs[id]?.startsWith('data:image/'),'Missing art '+id)

 }
 let manifest,ranges
 if(name==='studio'){
  const payload=JSON.parse(embedded(html,'map'))
  ranges=payload[0];manifest=payload[1]
  for (const edition of ['Classic','Enamel','Modern']){
    for (const unit of ['Dragon','Warrior','Dragon-Warrior','Thunder','Unicorn','Griffin','Firebird','Lion','Helmet','Tiger','Tiger-Animal','Tiger-Warrior','MegaTiger'])assert(manifest[unit+'-'+edition]?.length>0)
  }
  assert.equal(Object.keys(manifest).length,39)
  for (const route of [...deepLinks,'tiger-profile'])assert(html.includes(route),'Missing Studio route '+route)
 }else{
  assert.equal(routes.bundle(name),name)
  assert(page.includes('data-zord="'+name+'"'))
  const payload=JSON.parse(embedded(html,'index'))
  manifest=payload[0];ranges=payload[1]
  if(name==='special'){
   for(const kind of ['Dragon','Falcon','MegaTiger','Thunder','Tiger'])assert(manifest[kind]?.length>0)
  }else if(name==='hips'){
   assert.deepEqual(Object.keys(manifest),['Master'])
   assert(manifest.Master.length>0)
  }else if(name==='hands'){
   for(const side of ['L','R'])for(const kind of ['Master','RedWarrior','ThunderLion','Ninja','Mastodon','Dragonzord'])assert(manifest[kind+'-'+side]?.length>0)
  }else{
   assert(html.includes('dragonzord-jaw'))
   for(const kind of ['Dragonzord','Fighting','Mega'])assert(manifest[kind]?.length>0)
  }
 }
 const bank=inflateSync(Buffer.from(embedded(html,'data'),'base64'))
 for(const [key,ids] of Object.entries(manifest)){
  const bytes=i=>{
   const [start,len]=ranges[i]
   assert(start>=0&&len>0&&start+len<=bank.length)
   return bank.subarray(start,start+len)
  }
  const doc=JSON.parse(bytes(ids[0]))
  assert(doc.nodes.length&&doc.meshes.length&&doc.asset.version==='2.0',key)
  assert.equal(ids.length,1+doc.bufferViews.length,key)
  assert(doc.images?.every(x=>!x.uri)??true,key)
  for(const [i,v] of doc.bufferViews.entries())assert.equal(bytes(ids[i+1]).length,v.byteLength,key)
 }
 const data=new Uint8Array(bank.buffer,bank.byteOffset,bank.length)
 if(name==='studio'){
  for(const [key,ids] of Object.entries(manifest)){
   const unit=key.slice(0,key.lastIndexOf('-')),edition=key.slice(key.lastIndexOf('-')+1)
   const {scene}=await renderAsset(data,ranges,ids)
   augmentCompanions(scene,unit,edition)
   let triangles=0
   scene.traverse(o=>{if(o.isMesh)triangles+=countTriangles(o)})
   assert(triangles>0&&triangles<=100000,key+' has '+triangles+' triangles')
   if(['Thunder','Firebird','MegaTiger'].includes(unit))verifyFirebird(scene,edition,key)
  }
 }
 if(name==='special'){
  const assembly=await createAssembly(async key=>{
   const asset=await specialAsset(data,ranges,manifest,key)
   if(key==='Falcon')assert.equal(asset.animations[6].name,'Dock medallion')
   if(key==='Thunder'||key==='MegaTiger')verifyFirebird(asset.scene,'Enamel',key+' Special')
   return asset
  })
  for(const {id} of modes){
   for(const bird of [false,true])for(const t of [0,.25,.5,.75,1,.34,1]){
    assembly.set(id,t,bird)
    if(t===1&&[4,7,9,11,13].includes(id))verifyFirebird(assembly.root,'Enamel','Special '+id)
    const bounds=new Box3().setFromObject(assembly.root)
    assert(!bounds.isEmpty()&&[...bounds.min,...bounds.max].every(Number.isFinite),id+' motion')
    assert.equal(!!assembly.root.getObjectByName('Falcon'),bird)
   }
  }
  console.log('All 13 formations with and without Falcon, dock clip and preview artwork verified.')
 }
 console.log('Verified',Object.keys(manifest).length,'embedded models in',name,createHash('sha256').update(html).digest('hex'))
}

const files=readdirSync('dist',{recursive:true,withFileTypes:true}).filter(f=>!f.isDirectory())
for(const f of files){
 assert(f.isFile(),f.name+' is not a regular file')
 if(f.name.endsWith('.bin'))assert(statSync(f.parentPath+'/'+f.name).size<=11*1024**2,f.name+' exceeds 11 MiB')
}
assert.deepEqual(files.map(f=>(f.parentPath+'/'+f.name).slice(5)).sort(),[...shipped].sort())
console.log('Verified every public file is referenced. No model downloads, source maps, or old bundles.')
