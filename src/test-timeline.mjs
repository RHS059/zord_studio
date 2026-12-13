import {strict as assert} from 'node:assert'
import {compileTimeline} from './timeline.mjs'

// Numerical fixtures only. These tests never read or modify any shot list.
const source={fps:24,frameCount:360,modelFps:24,modelFrames:360}
const previous=compileTimeline(source)
for(let f=0;f<=360;f++){
 const x=f/24
 assert.ok(Math.abs(previous.at(x).t-x)<1e-10)
 assert.ok(Math.abs(previous.clockAt(x)-x)<1e-10)
}
const durationOnly=compileTimeline({...source,frameCount:1800})
for(let f=0;f<=1800;f++){
 const x=f/24
 assert.ok(Math.abs(durationOnly.at(x).t-x/5)<1e-10)
 assert.ok(Math.abs(durationOnly.clockAt(x/5)-x)<1e-10)
}
const vectors=[
 {id:'a',frame:0,endFrame:240,motion:[[0,0],[240,240]],loop:[0,24]},
 {id:'b',frame:240,endFrame:480,motion:[[0,48],[120,48],[240,0]]},
 {id:'c',frame:480,endFrame:1800,motion:[[0,0],[1320,360]]}
]
const data={...source,frameCount:1800,shots:vectors}
const film=compileTimeline(data)
assert.equal(film.duration,75)
assert.equal(film.at(0).u,0)
assert.equal(film.at(8.5).t,.5)
assert.equal(film.at(10).id,'b')
assert.equal(film.at(10).elapsed,0)
assert.equal(film.at(14).t,2)
assert.equal(film.at(17.5).t,1)
assert.equal(film.at(20).id,'c')
assert.equal(film.at(75).t,15)
assert.equal(film.at(75).u,1)
assert.equal(film.at(-1).clock,0)
assert.equal(film.at(76).clock,75)
for(let i=0;i<=1800;i++){
 const x=i/24,t=film.at(x)
 assert.deepEqual(film.at((x/film.duration)*film.duration).id,t.id)
 assert.ok(Math.abs(film.at(film.clockAt(t.t)).t-t.t)<1e-8)
}
assert.throws(()=>compileTimeline({...data,frameCount:1801}))
assert.throws(()=>compileTimeline({...data,shots:[vectors[0],vectors[2]]}))
assert.throws(()=>compileTimeline({...data,events:[{id:'x',frame:0,endFrame:20,pan:1.1}]}))
console.log('PASS. Identity, time stretching, loops, holds, reverse, cut boundaries, clipping, inverse mapping and invalid edit checks.')
