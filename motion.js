import {herdMember} from './hazards.js'
// Target-speed controller. Braking to a complete stop latches the rest state.
export function drive(r,k,h){
 const prev=r.v
 if(k.walk)r.cruise=2.6
 if(k.trot)r.cruise=6.3
 if(k.up||k.fast||k.gallop)r.cruise=16+r.level
 const skid=k.slow&&r.v>11&&(k.left||k.right||k.down)
 const sprint=k.fast&&!r.exhaust&&!k.slow&&!r.slide
 const desired=k.slow?0:sprint?26+r.level*.7:k.up?20+r.level:r.cruise
 const target=Math.min(desired,r.slide?13:30)
 const braking=target<r.v
 const rate=skid?22:k.slow?14+Math.min(4,r.v*.3):braking?12:r.v<3.5?6:11
 const impulse=rate*h*(r.y>0?.22:1)
 r.v+=Math.max(-impulse,Math.min(impulse,target-r.v))
 if(r.v<.001&&k.slow)r.cruise=r.v=0
 r.acceleration=(r.v-prev)/h
 r.energy=Math.max(0,Math.min(100,r.energy+h*(sprint?-15:r.v<4?17:10-r.level)))
 r.mode=r.hit>1?'hurt':r.y||r.jumpAge<.05?'jump':r.landing>0?'land':r.v===0?'idle':
   skid||r.slide&&r.v>4?'skid':k.slow?'brake':r.v<3.5?'walk':r.v<8.5?'trot':r.v<22?'gallop':'sprint'
 if(r.mode!==r.lastMode){r.modeAge=0;r.lastMode=r.mode}
 else r.modeAge+=h
}

// Clip the segment against the moving obstacle in relative coordinates.
// Each signed separation is linear over one 1/120 s interval.
export function swept(o,a,b,old,r){
 if(!a.active&&!b.active)return false
 if(o.type==='stampede'){
   for(let i=-1;i<=1;i++){
     const prev=herdMember(a,o,i),next=herdMember(b,o,i)
     const bounds={active:true,w:.73,height:1.38,depth:.37}
     if(swept({type:'member',d:next.d},{...bounds,x:prev.x+prev.side*.1},
              {...bounds,x:next.x+next.side*.1},old,r))return true
   }
   return false
 }
 let enter=0,exit=1
 const clip=(p,q)=>{
   if(p>0&&q>0)return false
   if(p>0)enter=Math.max(enter,p/(p-q))
   if(q>0)exit=Math.min(exit,p/(p-q))
   return enter<=exit
 }
 const half=r.slide?.31:.34
 const x0=old.x-a.x,x1=r.x-b.x
 if(!clip(o.d-old.d-a.depth,o.d-r.d-b.depth)||!clip(old.d-o.d-a.depth,r.d-o.d-b.depth))return false
 if(!clip(x0-a.w-half,x1-b.w-half)||!clip(-x0-a.w-half,-x1-b.w-half))return false
 if(o.type==='gate')return !r.slide
 if(o.type==='wall')return true
 return clip(old.y-a.height,r.y-b.height)
}
