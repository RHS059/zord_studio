// Check the first-paint gate before any viewer code or film assets load.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {execFileSync} from 'node:child_process'
const page=readFileSync('src/template.html','utf8')
const gate=page.split('id="familyBar"')[0].match(/<script>([\s\S]*?)<\/script>/)[1]
function check(link,expected=''){
 const classes=new Set(),events={}
 const url=new URL(link,'https://viewer.test/')
 const location={hash:url.hash,search:url.search,reload(){this.reloaded=true}}
 const document={documentElement:{classList:{
  add(...names){for(const n of names)classes.add(n)},
  contains(name){return classes.has(name)}
 }}}
 const window={document,location,addEventListener:(event,f)=>events[event]=f}
 runInNewContext(gate,{document,location,window,URLSearchParams,addEventListener:window.addEventListener})
 assert.equal(window.publicWatch,expected,link)
 for(const c of ['public-watch','public-loading'])assert.equal(classes.has(c),!!expected,link)
 return hash=>{
  location.hash=hash
  let stopped=false
  events.hashchange({stopImmediatePropagation(){stopped=true}})
  assert.equal(stopped,!!location.reloaded)
  return !!location.reloaded
 }
}
for(const film of ['','-ninja','-falcon','-thunder','-tiger','-mega-tiger','-mastodon','-mastodon-cannons']){
 for(const finish of ['','-classic','-modern','-enamel']){
  const route='#watch'+film+finish
  check(route)
  check(route+'?public',route)
  check(route+'?src=share&public=0',route)
  check('?public'+route,route)
 }
}
for(const link of ['#watch?private=public','#watch?publicity=1','#watch-invalid?public','#ape?public','?public#hips','#film?public'])check(link)
assert(check('#ape')('#watch-thunder?public'))
assert(check('#watch?public','#watch')('#watch-falcon?public'))
assert(check('#watch?public','#watch')('#ape'))
assert(!check('#ape')('#watch'))
const css=readFileSync('src/hosted.css','utf8')
const hidden=css.match(/\.public-watch :is\(([^)]+)\)\{display:none!important/)[1].split(',')
for(const id of ['#leaveFilm','#filmPicker','#filmEdition','#timeline','#familyBar'])assert(hidden.includes(id),id)
for(const id of ['#go','#mixButton','#sound'])assert(!hidden.includes(id),id)
assert.match(page,/id="publicLoading"[^>]*>loading content</)
console.log('Public and regular film links, all finish suffixes, and unrelated routes passed.')
for(const link of ['#watch?public','#watch-falcon-classic?public=1']){
 execFileSync(process.execPath,['src/test-films.mjs',link],{stdio:'inherit'})
}
