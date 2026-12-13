import {readFileSync} from 'node:fs'
import {compileTimeline} from './timeline.mjs'
const data=JSON.parse(readFileSync(new URL('./timeline.json',import.meta.url)))
const film=compileTimeline(data)
for(let f=0;f<=film.frameCount;f++){
 const {t}=film.at(f/film.fps)
 if(!Number.isFinite(t)||t<0||t>film.sourceDuration+1e-6)throw Error('Invalid model time at frame '+f)
}
console.log('Film',film.frameCount,'frames at',film.fps,'fps;',film.duration,'seconds;',data.shots.length,'retimed takes')
