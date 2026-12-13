// Test-only Web Audio graph. Future stop times remain scheduled until pause.
export class Clock{
 static voices=[]
 static active
 constructor(){this.currentTime=0;Clock.active=this}
 node(fields={}){return {connect(destination){this.next=destination},disconnect(){this.off=true},...fields}}
 createDynamicsCompressor(){return this.node({threshold:{},knee:{},ratio:{},attack:{},release:{}})}
 createStereoPanner(){return this.node({pan:{value:0}})}
 createGain(){
  const gain={value:0,events:[],setTargetAtTime(value){this.value=value},cancelScheduledValues(){},
   setValueAtTime(value,time){this.events.push([value,time])},linearRampToValueAtTime(value,time){this.events.push([value,time])}}
  return this.node({gain})
 }
 createBuffer(channels,length,sampleRate){
  const data=Array.from({length:channels},()=>new Float32Array(length))
  return {duration:length/sampleRate,sampleRate,getChannelData:index=>data[index]}
 }
 createBufferSource(){
  const source=this.node({
   playbackRate:{value:1},
   start(time,offset,duration){Object.assign(this,{time,offset,duration})},
   stop(when){if(when==null)this.stopped=true;else this.end=when}
  })
  Clock.voices.push(source)
  return source
 }
 async resume(){}
 async decodeAudioData(){return {duration:1345/24}}
}
