// Give the real editor a minimal DOM and retain references to its live sliders.
export function poseFixture(){
 const elements=new Map()
 class Element{
  children=[];dataset={};htmlFor={};style={setProperty(){}}
  classList={toggle(){},contains(){return false}}
  set id(name){elements.set(name,this)}
  setAttribute(k,v){this[k]=v}
  append(o){this.children.push(o)}
  replaceChildren(){this.children=[]}
 }
 function ui(key){
  if(!elements.has(key))elements.set(key,new Element())
  return elements.get(key)
 }
 globalThis.document={getElementById:ui,createElement:()=>new Element(),body:new Element()}
 globalThis.MutationObserver=class{observe(){}}
 ui('sides').children=['R','L'].map(side=>Object.assign(new Element(),{dataset:{side}}))
 return ui
}
