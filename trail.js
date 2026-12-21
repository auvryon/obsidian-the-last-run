import * as T from 'three'
import {ground} from './world.js'

// Alpha masks stay independent of the shadow texture and the scene lighting.
function mask(draw){
 const pad=document.createElement('canvas');pad.width=pad.height=128
 const ctx=pad.getContext('2d')
 draw(ctx)
 return new T.CanvasTexture(pad)
}
export function trail(scene,texture,animal,sound){
 const stamp=mask(ctx=>{
   for(const [x,y,w,h,a] of [[64,81,32,23,0],[43,93,13,14,0],[85,93,13,14,0],[26,49,10,16,-.37],[50,33,11,18,-.15],[77,31,11,18,.15],[102,49,10,16,.37]]){
     ctx.beginPath();ctx.ellipse(x,y,w,h,a,0,Math.PI*2)
     const g=ctx.createLinearGradient(x,y-h,x,y+h)
     g.addColorStop(0,'#ffffff');g.addColorStop(.26,'#151515');g.addColorStop(.78,'#505050');g.addColorStop(1,'#eeeeee')
     ctx.fillStyle=g;ctx.fill()
   }
 })
 const powder=mask(ctx=>{
   for(let i=0;i<77;i++){
     const a=i*2.4,r=42*Math.sqrt(i/77),x=64+r*Math.cos(a),y=64+r*Math.sin(a)
     const g=ctx.createRadialGradient(x,y,0,x,y,16+10*Math.cos(i*13))
     g.addColorStop(0,'#ffffff70');g.addColorStop(1,'#ffffff00')
     ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
   }
 })
 const grain=mask(ctx=>{
   ctx.fillStyle='white';ctx.beginPath();ctx.arc(64,64,55,0,Math.PI*2);ctx.fill()
 })
 const size=48,perStrike=36
 const positions=new T.BufferAttribute(new Float32Array(size*perStrike*3),3).setUsage(T.DynamicDrawUsage)
 const geo=new T.BufferGeometry();geo.setAttribute('position',positions)
 const sand=new T.Points(geo,new T.PointsMaterial({map:grain,transparent:true,opacity:.89,depthWrite:false}))
 sand.frustumCulled=false;scene.add(sand)
 function planes(map,w,h,capacity,opacity){
   const mesh=new T.InstancedMesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false}),capacity)
   mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);return mesh
 }
 const marks=planes(stamp,.25,.31,size,.83),shadows=planes(texture,.48,.64,4,.85)
 marks.name='paw prints'
 const dust=planes(powder,1,1,size*3,.57)
 dust.renderOrder=2;sand.renderOrder=3;marks.renderOrder=1
 const p=new T.Object3D(),v=new T.Vector3(),cycles=[0,0,0,0]
 function place(mesh,x,z,yaw,scale){
   p.position.set(x,ground(x,z)+.022,-z)
   p.rotation.set(-Math.PI/2+ground(x,z+.5)-ground(x,z-.5),yaw,ground(x+.5,z)-ground(x-.5,z),'ZXY')
   p.scale.setScalar(scale);p.updateMatrix();mesh.setMatrixAt(mesh.count++,p.matrix)
 }
 let next=0,lastSpray=-1,current
 const pool=Array.from({length:size},()=>({t:-Infinity}))
 function puff(x,z,t,r,side,kind){
   const h=pool[next]
   next=(next+1)%size
   h.x=x;h.z=z;h.y=ground(x,z);h.t=t;h.yaw=animal.rotation.y
   h.speed=r.v;h.power=Math.min(1,r.v/24);h.kind=kind;h.side=side
   h.wind=.35+Math.sin(t)*.42-.22*r.vx
 }
 function update(r,run,winter){
   // Use simulation time so pausing leaves every particle and print in place.
   const t=r.time
   if(current!==r){
     current=r;lastSpray=-1;cycles.fill(0)
     for(const a of pool)a.t=-Infinity
   }
   marks.count=shadows.count=dust.count=0
   sand.visible=dust.visible=run||r.time>0
   animal.updateMatrixWorld()
   for(const [i,paw] of animal.paws.entries()){
     v.setFromMatrixPosition(paw.matrixWorld)
     const x=v.x,z=-v.z,height=v.y-ground(x,z)
     if(height<.29)place(shadows,x,z,animal.rotation.y,Math.min(1,1.35-height*4.5))
     // A short support phase can fall entirely between two rendered frames.
     const strike=paw.cycle<cycles[i]-.28
     cycles[i]=paw.cycle
     if(!run||r.v<.01||r.y)continue
     if(r.mode==='skid'){
       if(i===3&&t-lastSpray>.045){
         puff(x,z,t,r,paw.side,'skid');lastSpray=t
       }
     }else if(strike&&paw.cadence>0){
       const age=paw.cycle/paw.cadence
       if(r.landing>0&&age+.065>.18-r.landing)continue
       sound.paw(paw.side,i)
       const contactZ=paw.stance?z:-animal.position.z+(paw.fore?.55:-.55)+paw.stride-r.v*age
       puff(x,contactZ,t-age,r,paw.side,'step')
     }
   }
   shadows.instanceMatrix.needsUpdate=true
   let cursor=0
   const reduced=animal.reduced
   dust.material.color.set(winter?0xcdedff:r.region>=4?0xb3aa80:r.region===1?0xe69760:0xdc8f45)
   sand.material.color.set(winter?0xf4ffff:0xa15e2c)
   sand.material.size=winter?.052:.033
   marks.material.color.set(winter?0x83bae5:0xb87d42)
   for(let j=0;j<size;j++){
     const a=pool[j],age=t-a.t
     if(age<0||age>6)continue
     const land=a.kind==='land',skid=a.kind==='skid'
     if(!skid)place(marks,a.x,a.z,a.yaw,(land?1.12:1)*Math.min(1,6-age))
     const life=land?.84:winter?.48:.61
     if(age>=life)continue
     const strength=(land?1.65:skid?1.18:.18+a.power)*(reduced?.32:1)
     const radius=(.21+age*3.1)*strength*Math.sqrt(1-age/life)
     const lateral=a.wind+a.side*(land?3.9:2.8)*strength*.72
     // Forward momentum decays as wind carries the fine powder away.
     const carry=a.speed*.088*(1-Math.exp(-age*6.))
     if(!reduced||land){
       for(let k=0;k<(land?3:2);k++){
         p.position.set(a.x+age*(lateral+.99*(k-1)+.72*Math.sin(j*32+k)),a.y+.082+age*(.79+.78*k+.29*Math.cos(j*4))*strength,-a.z-carry+age*(1.4+k*.68))
         p.rotation.set(-.43,0,age*(k-1)+j*.35)
         p.scale.set(radius*(1.34+.17*k),radius*(.76+.18*k),1);p.updateMatrix()
         dust.setMatrixAt(dust.count++,p.matrix)
       }
     }
     const amount=Math.min(perStrike,Math.ceil((land?24:17)*strength))
     for(let k=0;k<amount;k++){
       const i=k+perStrike*j
       const lift=age*(1.04+(1.69+Math.sin(i*7))*strength-6.8*age)
       if(lift<0)continue
       positions.setXYZ(cursor++,a.x+age*(lateral+Math.sin(41*i)*2*strength),a.y+.04+lift,-a.z-carry*.54+age*(1.35+Math.cos(i*8))*strength)
     }
   }
   marks.instanceMatrix.needsUpdate=dust.instanceMatrix.needsUpdate=true
   geo.setDrawRange(0,cursor)
   positions.needsUpdate=true
 }
 update.land=r=>{
   for(const side of [-1,1])puff(r.x+side*.15,r.d+.61+side*.045,r.time,r,side,'land')
 }
 return update
}
export function burst(scene){
 const points=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(288),3)
 points.setAttribute('position',pos)
 const particles=new T.Points(points,new T.PointsMaterial({size:.075,transparent:true,depthWrite:false}))
 particles.frustumCulled=false;scene.add(particles)
 let start=-10,x,y,z
 return (r,t,event)=>{
   if(event){
     start=t;x=r.x;y=ground(x,r.d)+.4+r.y;z=-r.d-1
     particles.material.color.set(({hit:0xff8c3a,break:0xc89a53,water:0x35ffe8,win:0xffdf80})[event])
   }
   let a=t-start
   particles.visible=a>=0&&a<1
   if(!particles.visible)return
   particles.material.opacity=1-a
   for(let i=0;i<96;i++){
     let f=Math.sin(i*7.1)*5
     pos.setXYZ(i,x+a*f*Math.cos(i),y+a*(3+Math.sin(38*i)*3)-5*a*a,z+a*f*Math.sin(i))
   }
   pos.needsUpdate=true
 }
}
