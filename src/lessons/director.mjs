// Optional timed playback. A scene change discards the tour without applying stale presets.
export function createDirector({steps,save,restore,enter,invalidate}){
 let backup,index=-1,playing=false,elapsed=0,aside=null,original=null
 const current=()=>aside||steps[index]||original
 function discard(){
  backup=original=aside=null
  index=-1;playing=false;elapsed=0
 }
 function close(){
  const saved=backup
  discard()
  if(saved)restore(saved)
  invalidate()
 }
 function go(i){
  if(i<0||i>=steps.length)return
  if(!backup)backup=save()
  index=i;elapsed=0;aside=null
  enter(steps[i].patch)
  invalidate()
 }
 return {
  get note(){return current()},get index(){return index},get total(){return steps.length},
  get playing(){return playing},get question(){return !!aside},
  show(note){discard();original=note;invalidate()},
  start(){if(index<0)original=null;playing=true;go(0)},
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
