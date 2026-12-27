// Agent-provided annotations share one timeline and never mutate the simulation.
export function createDirector({invalidate}){
 let steps=[],index=-1,playing=false,elapsed=0,aside=null,original=null
 const current=()=>aside||steps[index]||original
 function discard(){
  steps=[];original=aside=null
  index=-1;playing=false;elapsed=0
 }
 function close(){
  discard()
  invalidate()
 }
 function go(i){
  if(i<0||i>=steps.length)return
  index=i;elapsed=0;aside=null
  invalidate()
 }
 return {
  get note(){return current()},get index(){return index},get total(){return steps.length},
  get playing(){return playing},get question(){return !!aside},
  show(note){discard();original=note;invalidate()},
  start(notes){discard();steps=notes;playing=true;go(0)},
  next(){if(index===steps.length-1)close();else go(index+1)},
  prev(){if(index>0)go(index-1)},
  pause(){if(playing){playing=false;invalidate()}},
  toggle(){if(index>=0){playing=!playing;invalidate()}},
  interrupt(note){if(!current())throw Error('请先打开一个讲解');aside=note;invalidate()},
  resume(){aside=null;invalidate()},
  tick(dt){
   if(index<0||!playing||aside)return
   elapsed+=dt
   if(elapsed<9)return
   if(index+1<steps.length)go(index+1)
   else{playing=false;invalidate()}
  },close
 }
}
