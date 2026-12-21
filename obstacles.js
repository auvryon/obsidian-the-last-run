import * as T from 'three'
import {ground} from './world.js'
import {hazard,hints,herdMember} from './hazards.js'
const {sin,cos,abs,PI}=Math

export function obstacles(scene){
 let winter=false
 const obj=new T.Object3D(), color=new T.Color(), batches=[]
 const stone=new T.MeshStandardMaterial({roughness:.84})
 stone.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 relief;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrelief=(instanceMatrix*vec4(position,1.)).xyz;')
   s.fragmentShader='varying vec3 relief;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float layer=sin(dot(relief,vec3(1.6,19.,.6))+sin(relief.x*5.2+relief.z*8.));
    float grit=fract(sin(dot(floor(relief*96.),vec3(23.,43.,19.)))*5814.);
    diffuseColor.rgb*=.85+.26*grit+.13*layer;
   `)
 }
 function batch(geo,material=stone,capacity=180){
   const m=new T.InstancedMesh(geo,material,capacity)
   m.frustumCulled=false;m.castShadow=m.receiveShadow=material===stone
   m.count=0;scene.add(m);batches.push(m)
   return (x,y,d,w,h,b,c,z=0,p=0,q=0)=>{
     if(m.count===capacity)return
     obj.position.set(x,y,-d);obj.rotation.set(p,q,z);obj.scale.set(w,h,b);obj.updateMatrix()
     color.set(c)
     if(winter&&material===stone&&c!==0xeaffff){
       const l=.09+.91*color.r
       color.setRGB(l*.21,l*.63,l)
     }else if(winter&&material===shine&&c===0x100b12)color.set(0x04163a)
     m.setMatrixAt(m.count,obj.matrix);m.setColorAt(m.count++,color)
   }
 }
 const cube=new T.BoxGeometry()
 const brick=batch(cube),thorn=batch(new T.ConeGeometry(1,1,7))
 const shine=new T.MeshBasicMaterial({toneMapped:false})
 const trim=batch(cube,shine),crystal=batch(new T.OctahedronGeometry(),shine)
 const stoneGeo=new T.IcosahedronGeometry(1,2),attr=stoneGeo.attributes.position
 for(let i=0;i<attr.count;i++){
   const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i)
   let k=.94+.06*Math.cos(10*x+5*y+7*z)
   attr.setXYZ(i,k*x,k*Math.tanh(1.84*y),k*z)
 }
 stoneGeo.computeVertexNormals()
 const chips=batch(new T.DodecahedronGeometry(1,0),stone,520)
 const rock=batch(stoneGeo), wood=batch(new T.CylinderGeometry(1,1,1,18))
 const debugBox=batch(cube,new T.MeshBasicMaterial({color:0xff32ae,wireframe:true,depthTest:false}))
 const white=0xffdfa0, amber=0xff982c, black=0x361e1b
 return function update(race,debug=false,polar=false){
  winter=polar
  for(const m of batches)m.count=0
  if(race)for(let j=race.index;j<race.list.length;j++){
   const o=race.list[j],{d,type}=o
   if(d>race.d+165)break
   if(o.done||d<race.d-1.25)continue
   const {x,w,height,depth,lift,progress,t,dir}=hazard(o,race.time,race.d),y=ground(x,d)
   const biome=Math.floor(d/2000)%6,green=biome>=4
   const strata=green?[0x354338,0x536049,0x6b704e]:[0x562b26,0x904c35,0xbc7145]
   const rand=i=>.5+.5*Math.sin(237*i+o.phase*27+Math.sin(i*7)*14)
   if(debug&&type!=='stampede')debugBox(x,y+height/2,d,w*2,height,depth*2,0xffffff)
   if(hints[type]){
    // Paired glints in the dust mark the moving footprint, even before impact.
    for(const side of [-1,1]){
     const a=x+w*side
     trim(a,ground(a,d)+.105,d,.058,.044,depth*1.9,amber)
     trim(a-side*.17,ground(a,d-depth)+.105,d-depth,.4,.04,.055,amber)
    }
    drawEvent({x,w,y,d,height,depth,lift,progress,t,dir,type,rand,strata,phase:o.phase,debug,close:d-race.d<56})
    continue
   }
   if(winter&&type==='rock'){
    rock(x,y+.22,d,w,.56,1.06,0x512630)
    for(let i=-3;i<=3;i++){
      const a=x+i*w*.24,h=1.18-.055*i*i
      const g=ground(a,d),z=d-.35+.23*cos(i*8)
      thorn(a,g+h*.47,z,.45,h,.51,i%2?0xcb9251:0x923a31,-i*.15)
      thorn(a,g+h*.86,z,.135,h*.28,.16,0xeaffff,-i*.15)
    }
   }else if(type==='rock'||type==='roller'){
    if(type==='rock'){
     rock(x,y+.36,d,w,.85,1.1,0x6e3627,0,0,o.phase)
     rock(x+.75,y+.15,d-.5,.68,.56,.52,0x995340)
     rock(x-.76,y+.13,d-.62,.65,.36,.61,0x844332)
    }else{
     rock(x,y+.98,d,w,1.07,1.09,0x473237,-x)
     for(let n=0;n<6;n++){
       let a=n*Math.PI/3-x
       trim(x+.64*Math.sin(a),y+.98+.64*Math.cos(a),d-.81,.085,.32,.12,amber,-a)
     }
    }
   }else if(type==='gate'||type==='wall'){
    const gate=type==='gate'
    // Two leaning outcrops support a shelf undercut by wind and water.
    if(gate){
     if(winter)for(let k=-22;k<=22;k++){
       const a=k*.27,h=.18+.45*rand(k)
       thorn(a,ground(a,d)+1.53-h*.5,d-1.08,.14,h,.17,k%3?0xeaffff:0x972433,PI)
     }
     for(const sign of [-1,1]){
      const a=sign*7.35
      rock(a,y+1.6,d,1.4,3.25,1.25,strata[0],sign*.045)
      rock(a+sign*.54,y+3.4,d+.2,2.2,1.12,1.44,strata[1])
     }
     for(let i=-6;i<=6;i++){
      const a=i*.98,b=ground(a,d),h=.87+.021*i*i+.39*rand(i)
      rock(a,b+1+h,d,.99,h,1.04,strata[(i+7)%3],.09*Math.sin(i))
      chips(a,b+1.37,d-.64,.85,.38,.46,strata[0],.13*Math.cos(i))
      if(winter)rock(a,b+1+1.76*h,d,.98,.36,1.09,0xeaffff)
      else if(green){
        rock(a,b+1+1.75*h,d,.95,.34,1.05,0x485721)
        for(let k=0;k<4;k++){
         const l=.35+rand(i*7+k)*.69
         thorn(a+.23*k-.35,b+1.1+1.71*h-l*.5,d-.96,.09,l,.07,0x3e551d,3.15+.13*Math.sin(race.time+i))
        }
      }
      // Chipping along the unstable lower lip.
      const t=(race.time*.86+rand(i+99))%1
      chips(a+.14*t,b+1.16-1.25*t*t,d-1,.048,.074,.054,strata[2],t*6)
      trim(a,b+1.17,d-1.06,.78,.045,.038,amber)
     }
    }else{
     // Elongated fractured columns, low scree and an uneven skyline.
     for(let i=-3;i<=3;i++){
      const a=x+i*.946,b=ground(a,d),h=2.05+.65*rand(i)
      rock(a,b+h-.43,d,.68,h+.41,1.06,strata[(i+3)%3],.048*Math.sin(i))
      rock(a,b+.37,d-.46,.63,.53+.6*rand(i+7),.82,strata[0])
      if(green||winter)chips(a,b+h*1.91,d,.7,.44,1.08,winter?0xeaffff:0x576526)
      for(let k=0;k<3;k++)chips(a+rand(k+i)-.5,b+.09,d-1.02,.23,.12+rand(i*k)*.22,.33,strata[1],k)
     }
    }
    // Obsidian inlays distinguish the traverse and the impassable face.
    for(let i=-1;i<=1;i++){
      const a=x+i*w*.58,b=ground(a,d)+1.92
      chips(a,b,d-1.04,.81,.56,.24,0x242027)
      for(let sign of [-1,1])trim(a+(gate?sign*.26:0),b,d-1.27,.70,.095,.045,white,sign*.62)
    }
   }else if(type==='log'){
    wood(x,y+.39,d,.55,w*2,.55,0x5a301c,Math.PI/2)
    for(let s of [-1,1])wood(x+s*w,y+.39,d,.46,.042,.46,0xeabc72,Math.PI/2)
    for(let k=-2;k<=2;k++)wood(x+k*1.33,y+.39,d,.565,.12,.565,0xc08339,Math.PI/2)
    for(let k=0;k<9;k++){
     let angle=k*.698+t*3.6
     wood(x,y+.39+.51*sin(angle),d+.51*cos(angle),.055,2*w-.28,.055,k%2?0x886042:0x351f16,PI/2)
    }
   }else if(type==='spikes'){
    for(let k=-6;k<=6;k++){
      let a=x+k*.27
      thorn(a,ground(a,d)+.5,d+.26*Math.cos(k*4),.218,1.47,.22,winter?(k%2?0xaf6242:0x694231):k%2?black:0x753c23,.15*Math.sin(k))
      thorn(a,ground(a,d)+1.06,d+.26*Math.cos(k*4),.074,.36,.074,white,.15*Math.sin(k))
    }
    brick(x,y+.45,d-.54,w*2,.16,.16,0xcd672d)
   }else{
    const water=type==='water',pit=type==='pit'
    let count=Math.ceil(w*6)
    for(let k=0;k<count;k++){
      let a=x-w+(k+.5)*2*w/count,b=ground(a,d)
      let tilt=Math.atan((ground(a,d+.2)-ground(a,d-.2))/.4)
      const edge=pit?.38*rand(k):.13*rand(k)
      trim(a,b+.062,d,2*w/count+.035,.06,depth*2-edge*progress,water?0x19ccbf:pit?0x100b12:0x643521,0,tilt)
      for(let s of [-1,1]){
       const u=d+s*(depth-edge*.5*progress),v=ground(a,u)
       chips(a,v+.025,u,.3,.06+.17*rand(k+s),.18+rand(k)*.19,water?0x6fffff:pit?strata[k%3]:0x883f25,s*rand(k))
       if(pit){
        if(winter)trim(a,v+.105,u,.32,.049,.13,0x63deff,0,tilt)
        chips(a,v+.047,u-s*.17,.22,.109,.28,0x28161a,s*.27)
        if(k%3===0){
         const t=(race.time*.72+rand(k+s))%1
         chips(a,v+.12+.34*Math.sin(t*3.14),u-s*(.19+t),.06,.045,.08,strata[2],t*7)
         trim(a,v+.1,u+s*.42,.046,.035,.7,0x372023,0,tilt,s*(rand(k)-.5))
        }
       }
      }
    }
    if(water){
     let t=race.time
     crystal(x,y+1.25+.2*Math.sin(3*t),d,.34,.75,.34,0x9afffa,0,0,t)
     for(let k=0;k<9;k++)crystal(x+Math.sin(k+t),y+(t+.7*k)%1.5,d+.7*Math.cos(k+t),.04,.08,.04,0x67ffff)
    }
   }
  }
  for(const m of batches){
    m.visible=m.count>0
    m.instanceMatrix.needsUpdate=true
    if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
 }
 // Decoration and collision both read the same sampled position. Moving swarms
 // and debris use one conservative boundary around the formation.
 function drawEvent({x,w,y,d,height:h,depth:b,lift,progress,t,dir,type,rand,strata,phase,debug,close}){
  const bark=0x61351d, gold=0xe9aa4b, moss=0x477027
  const groundLine=(a)=>ground(a,d)
  if(type==='avalanche'||type==='rubble'){
   const falling=type==='rubble'
   const count=falling?7:5
   for(let k=0;k<count;k++){
    const a=x+(k-(count-1)*.5)*(w*2/count),z=d+.23*sin(k*4)
    const rise=falling?lift*(3+rand(k)*7):.18*abs(sin(t*5+k))
    const radius=falling?.58:.64
    const q=groundLine(a)+rise+.5
    if(falling){
     brick(a,q,z,.87,.95+rand(k)*.35,1.23,strata[k%3],.31*cos(k)+lift*3)
     chips(a,q+.51,z,.49,.32,.66,0xb27a49,lift*2)
     if(k%2===0)trim(a,q,z-.63,.47,.084,.054,gold,lift*3)
    }else rock(a,q,z,radius,.64,.73,strata[k%3],-x*1.5+k)
    for(let n=0;n<(close?6:2);n++){
     const u=(t*1.8+rand(k*7+n))%1
     chips(a+.48*sin(7*n)*u,groundLine(a)+.06+.44*u*(1-u)*4,z-u,.089,.06,.09,strata[n%3],n+t)
    }
   }
  }else if(type==='bridge'){
   for(let i=-8;i<=8;i++){
    let a=i*.69,g=groundLine(a),collapse=Math.min(1,progress*1.44-abs(i)*.043)
    collapse=Math.max(0,collapse)
    trim(a,g+.085,d,.708,.048,b*2,0x16121a)
    for(let s of [-1,1]){
     brick(a,g+.15-.53*collapse,d+s*(.7+.53*collapse),.62,.115,1.41,i%2?bark:0x95603c,0,s*collapse*1.14)
     chips(a,g+.14,d+s*b,.34,.11,.17,0x8d5338,rand(i))
    }
   }
   for(let side of [-1,1]){
    wood(6.1*side,y+.37,d,.19,2.91,.19,bark)
    wood(6.1*side,y+.68,d,.22,.22,.22,gold)
   }
  }else if(type==='geyser'||type==='vortex'){
   const twist=type==='vortex'
   for(let i=0;i<(close?64:28);i++){
    const u=(t*(twist?.77:1.62)+rand(i))%1
    const r=twist?.38+.76*u:u*w*.85, angle=7*i+t*4+u*6
    const q=twist?u:u*(1-u)*4,size=.045+.14*rand(i+127)
    chips(x+r*cos(angle),y+q*h,d+r*.74*sin(angle),size*1.31,size,size,i%3===0?0xb76a31:0xf4b356,u*5)
   }
   for(let k=0;k<9;k++){
    let a=x+w*.86*cos(k*2.4)
    chips(a,groundLine(a),d+b*.75*sin(k*2.4),.32,.24,.34,0x975421,k)
   }
  }else if(type==='dune'||type==='flood'){
   const water=type==='flood'
   for(let i=-12;i<=12;i++){
    const a=x+i*w/12, g=groundLine(a)
    const wave=water?.87+.12*cos(i*.8+t*5):.88+.1*sin(i*.5+t)
    const z=d+.17*sin(t*3+i*.7), high=h*wave
    rock(a,g,z,w*.085,high,1,water?0x137f83:0xc47838,.14*sin(i+t))
    for(let n=0;n<(close?4:1);n++){
     let u=(t*1.74+rand(i*5+n))%1
     chips(a+.18*sin(n),g+high*(1-u*u),z-u,.19,.099,.173,water?0xc7f8e6:0xe2a24c,t+n)
    }
   }
  }else if(type==='quicksand'){
   for(let i=0;i<29;i++){
    const a=x+w*(i/14-1),g=groundLine(a)
    trim(a,g+.06,d,w*.075,.041,2*b,0x6f371d)
    let u=(t*.6+rand(i))%1
    chips(a,g+.07,d+sin(i*2+t)*b*.8,.14,.13*(1-u),.17,0xbb7031,t)
   }
   for(let i=0;i<36;i++){
    let a=x+w*cos(i*2.4+t)*.88
    chips(a,groundLine(a)+.07,d+b*sin(i*2.4+t)*.87,.26,.093,.16,0xb28445,i)
   }
  }else if(type==='tree'){
   const angle=dir*lift*1.48,pivot=x-dir*w
   for(let i=0;i<=18;i++){
    const offset=dir*i*2*w/18,a=pivot+offset*cos(angle),g=groundLine(a)+.39+offset*sin(angle)
    wood(a,g,d,.46,.44,.46,i%3?bark:0x442c15,PI/2+angle)
    if(i>10)chips(a,g+.29,d+.31*sin(i*4),.42,.37,.43,i%2?moss:0x2b5118,i)
    else if(i%3===0)thorn(a,g+.33,d-.19,.18,.66,.17,0x896346,.6+angle)
   }
  }else if(type==='column'||type==='platform'){
   const plate=type==='platform'
   for(let s of [-1,1]){
    brick(0,y+.024,d+s*.48,12,.083,.127,0x483832)
    for(let j=-5;j<=5;j++)chips(j,groundLine(j),d+s*.48,.22,.102,.17,0x624537,j)
   }
   if(plate){
    brick(x,y+h*.5,d,w*2,h,b*2,0x373334)
    for(let k=-4;k<=4;k++){
     chips(x+k*.47,y+h,d,.32,.095,b,0x88714c,k*.04)
     trim(x+k*.47,y+h*.61,d-b,.27,.068,.041,gold)
    }
   }else{
    wood(x,y+.62,d,.63,w*2,.63,0xb67139,PI/2)
    for(let k=-2;k<=2;k++)wood(x+k*.86,y+.62,d,.706,.21,.706,k%2?black:0xd3a15a,PI/2)
   }
  }else if(type==='pendulum'||type==='vine'){
   const trailing=type==='vine'
   if(winter&&trailing){
    for(let i=-5;i<=5;i++)thorn(x+i*w*.17,y+lift+.56,d,.21,1.15,.24,0xde8a35,PI+.17*sin(i+t))
   }else if(trailing){
    for(let k=0;k<18;k++){
     const a=x+w*.87*cos(k*2.4),g=groundLine(a)+lift
     wood(a,g+.54,d+sin(k)*.44,.059,1.1,.067,moss,.24*sin(t+k))
     chips(a,g+.51+sin(k*7)*.39,d-.44,.24,.19,.11,k%2?0x78932f:0x265425,k+t)
    }
   }else{
    rock(x,y+lift+.53,d,w,.57,b,0x383037,-x*.27)
    trim(x,y+lift+.56,d-.75,.31,.31,.08,gold,PI/4)
   }
   // Twin supports give the overhead fulcrum a clear silhouette.
   for(let s of [-1,1])wood(6.62*s,y+3.4,d,.36,9,.36,bark)
   wood(0,y+7.54,d,.36,14,.36,bark,PI/2)
   for(let i=0;i<19;i++){
    const u=i/18
    chips(x*u,y+7.54-(6.61-lift)*u,d,.12,.31,.13,trailing?moss:black,Math.atan(x/6.6))
   }
  }else if(winter&&type==='snake'){
   for(let i=-8;i<=8;i++){
    const a=x+.17*i
    thorn(a,groundLine(a)+.19,d+.21*sin(t*4+i),.23,.48,.26,i%2?0xeaffff:0x753221,.36*sin(i))
   }
  }else if(type==='snake'){
   const side=cos(t*1.08+phase)>0?1:-1
   for(let i=-14;i<=14;i++){
    const a=x+i*.103,z=d+.279*sin(i*.46+t*7*side)
    const size=.06+.054*(1+i*side/14)
    chips(a,groundLine(a)+size,z,size,size,size*1.18,i%4?0x473626:gold)
    if(i===14*side){
     rock(a,groundLine(a)+.22,z,.18,.16,.17,0x80602c)
     crystal(a+.07*side,groundLine(a)+.26,z-.16,.042,.035,.032,amber)
    }
   }
  }else if(type==='swarm'){
   for(let i=0;i<(close?68:28);i++){
    const a=x+sin(i+t*3)*w*.93,z=d+.75*sin(t*5+i*7)
    const g=y+.71+.61*sin(i*11+t*4)
    if(winter){crystal(a,g,z,.073,.13,.073,0xa8f9ff,t+i);continue}
    chips(a,g,z,.047,.043,.055,0x170c08)
    trim(a,g+.014,z,.136,.017,.033,0xffc972,sin(t*39+i))
   }
  }else if(type==='stampede'){
   for(let i=-1;i<=1;i++){
    const {x:a,d:z,run,side}=herdMember({x,t},{d,phase},i)
    const g=ground(a,z)+.67+.075*sin(run)
    if(debug)debugBox(a+side*.1,g,z,1.46,1.38,.74,0xffffff)
    rock(a,g,z,.62,.32,.22,i?0x884729:0xbd7947)
    rock(a+side*.44,g+.19,z,.13,.34,.131,0x98592f,-side*.58)
    rock(a+side*.61,g+.39,z,.22,.123,.13,0x4f2c20)
    for(let s of [-1,1]){
     thorn(a+side*.51,g+.54,z+s*.08,.036,.31,.035,black,.38*side)
     for(let f of [-1,1])wood(a+f*.31,g-.31,z+s*.13,.038,.74,.04,black,f*.62*sin(run+s*.61))
    }
   }
  }
 }
}
