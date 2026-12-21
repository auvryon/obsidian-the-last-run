import {drive,swept} from './motion.js'
import {diversify,hazard} from './hazards.js'
import {loadTime,launch,gravity} from './leap.js'
export const length=12000, step=1/120, regions=['The Golden Dunes','The Broken Canyon','The Forgotten Kingdom','The Wrath of the Desert','The Emerald Oasis','The Last Sanctuary']
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export function route(seed,level,lap=0){
 let s=(seed+lap*337)>>>0
 const rnd=()=> (s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296
 let list=[]
 for(let r=0;r<6;r++){
  let base=lap*length+r*2000
  for(let z=75,i=0;z<1950;z+=70-level*9-r*3+24*rnd(),i++){
   let types=['rock','spikes','pit','gate','roller','wall','mud','log']
   let type=r===0&&i<4?types[i]:types[Math.floor(rnd()*(r?8:5))]
   if(i%10===7)type='water'
   let w={rock:1.45,spikes:1.85,pit:5.95,gate:6,roller:1.12,wall:3.45,mud:2.9,log:3.5,water:1.35}[type]
   let x=w>5||i===0?0:(rnd()*2-1)*(6-w)
   if(type==='wall')x=Math.sign(x||1)*2.55
   const o={d:base+z,x,w,type,phase:rnd()*6}
   diversify(o,r,i,level)
   list.push(o)
  }
 }
 return list
}
export const center=(o,t,d=o.d)=>hazard(o,t,d).x
export class Race{
 constructor(seed,level,save={},endless=false){
 Object.assign(this,{seed,level,endless,cruise:16+level,mode:"idle",modeAge:0,landing:0,acceleration:0,near:0,x:0,y:0,v:0,vy:0,vx:0,d:0,hp:100,energy:100,time:0,damage:0,passed:0,max:0,score:0,region:0,hit:0,attack:0,dash:0,lock:0,buffer:0,jumpAge:2,clean:true,slide:false,exhaust:false,lap:0,index:0},save)
 this.list=route(seed,level)
 while(this.list[this.index]?.d<this.d)this.index++
 }
 snapshot(){let {seed,level,d,time,damage,passed,max,score,region}=this;return {seed,level,d,time,damage,passed,max,score,region}}
 tick(k,emit=()=>{},sens=1){
 let h=step,l=this.level
 const old={x:this.x,y:this.y,d:this.d}
 this.time+=h
 for(let key of ['attack','hit','lock','dash','buffer','landing','near'])this[key]=Math.max(0,this[key]-h)
 if(k.jump){this.buffer=.16;k.jump=false}
 if(this.buffer&&!this.y&&this.jumpAge>=loadTime){this.jumpAge=this.buffer<.16?loadTime-step:0;this.buffer=0}
 const pushing=this.jumpAge<loadTime
 this.jumpAge=Math.min(2,this.jumpAge+h);if(Math.abs(this.jumpAge-loadTime)<1e-8)this.jumpAge=loadTime
 if(pushing&&this.jumpAge>=loadTime){this.vy=launch;emit('jump')}
 if(k.attack&&!this.attack){this.attack=.46;emit('claw')}
 k.attack=false
 if(k.dash&&this.v>0&&!this.lock&&this.energy>=16){this.energy-=16;this.lock=.48;this.dash=.19;this.dir=k.dash;emit('dodge')}
 k.dash=0
 let oldY=this.y
 this.vy-=gravity*h;this.y=Math.max(0,this.y+this.vy*h)
 if(!this.y){this.vy=0;if(oldY){this.landing=.18;emit('land')}}
 let slide=!!(this.v>.25&&k.down&&!this.y&&this.jumpAge>=loadTime)
 if(slide&&!this.slide)emit('slide')
 this.slide=slide
 if(this.energy<=0)this.exhaust=true
 if(this.energy>28)this.exhaust=false
 drive(this,k,h)
 if(this.mode==='skid'&&!this.modeAge&&!slide)emit('slide')
 this.max=Math.max(this.max,this.v)
 let wind=this.region===3?Math.sin(this.time*2)*1.6:0
 this.vx+=((this.dash?this.dir*17:((+!!k.right)-(+!!k.left))*Math.min(9,this.v*.85)*sens+wind*Math.min(1,this.v/8))-this.vx)*Math.min(1,h*(this.dash?42:this.y?10:17))
 if(!this.v)this.vx=0
 this.x=clamp(this.x+h*this.vx,-5.55,5.55)
 if(Math.abs(this.x)===5.55&&this.x*this.vx>0)this.vx=0
 let before=this.d
 this.d+=h*this.v
 this.score+=h*this.v*(this.v>21?2:1)
 let o=this.list[this.index]
 if(o&&this.d>=o.d-6){
 const shape=hazard(o,this.time,this.d)
 const dx=this.x-shape.x,gap=Math.abs(dx)-shape.w-.34
 if(!o.done&&swept(o,hazard(o,this.time-h,before),shape,old,this)){
 const type=o.type
 o.done=true
 if(type==='water'){this.hp=Math.min(100,this.hp+16-l*3);this.energy=100;emit('water')}
 else if(type==='spikes'&&this.attack){this.score+=100;emit('break')}
 else if(!this.hit){
 const normal=Math.abs(dx)>shape.w-.3?Math.sign(dx):0
 const material=shape.material
 const severity={mud:7,sand:11,stone:19,metal:21,wood:15,vegetation:10,water:12}[material]??16
 const amount=type==='pit'?28:severity
 const speed=Math.hypot(this.v,this.vx)
 const dmg=Math.round(amount*(.68+l*.22)*(.62+speed/42)*(normal?.74:1))
 this.contact={type,material,speed,normal}
 this.hp=Math.max(0,this.hp-dmg);this.damage+=dmg;this.hit=1.3;this.clean=false;this.v*=normal?.65:.34
 this.normal=normal;this.mode='hurt'
 this.vx+=normal*7;emit('hit')
 if(!this.hp)emit('dead')
 }
 }
 if(this.d>o.d+shape.depth){
 if(!o.done&&o.type!=='water'){this.passed++;this.score+=25;if(shape.active&&gap>=0&&gap<.55){this.near=.46;this.score+=125;emit('bonus')}}
 this.index++
 }
 }
 if(this.d>=(this.lap+1)*length){
 if(!this.endless){this.d=length;if(this.clean)this.score+=500;emit('win');return}
 this.list=route(this.seed,l,++this.lap);this.index=0
 }
 let r=Math.floor(this.d/2000)%6
 if(r!==this.region){this.region=r;if(this.clean)this.score+=500;this.clean=true;this.hp=Math.min(100,this.hp+24-l*5);emit('checkpoint')}
 }
}
