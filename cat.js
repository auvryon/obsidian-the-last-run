import {leap,pawTarget,flight} from './leap.js'
import {ground} from './world.js'
import coatURL from './coat.webp'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const {sin,cos,PI,hypot,max,min,sqrt}=Math, tau=2*PI
function coat(){
  const map=new T.TextureLoader().load(coatURL)
  map.anisotropy=4
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace
  const m=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.016,roughness:.62})
  m.color.setRGB(1.51,1.78,2.15)
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(.76-diffuseColor.b*2.5,.55,.75);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.016,.019,.026),.24);`)
  }
  return m
}
// Cross sections sampled along a Catmull-Rom centreline. Each section
// describes lateral width and depth independently, preserving muscle volume.
function loft(parent,mat,rings=24,sides=20,u=1,v=1){
  const g=new T.BufferGeometry(),idx=[],uv=[],a=new Float32Array((rings+1)*(sides+1)*3)
  for(let i=0;i<=rings;i++)for(let j=0;j<=sides;j++){
    uv.push(j/sides*u,i/rings*v)
    const n=i*(sides+1)+j,k=n+sides+1
    if(i<rings&&j<sides)idx.push(n,n+1,k,k,n+1,k+1)
  }
  g.setIndex(idx);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('position',new T.BufferAttribute(a,3))
  const angles=Array.from({length:sides+1},(_,i)=>i*tau/sides)
  const sx=angles.map(cos),sy=angles.map(sin)
  // Broader shoulder girdle and taper into the lumbar region.
  const rib=Array.from({length:rings+1},(_,i)=>{
    const t=i/rings
    return sides===36&&rings===44 ? .024*Math.exp(-(((t-.27)/.115)**2))+.013*Math.exp(-(((t-.707)/.092)**2)) : 0
  })
  const mesh=new T.Mesh(g,mat)
  mesh.castShadow=true;mesh.frustumCulled=false
  parent.add(mesh)
  return p=>{
    const l=p.length-1
    function sample(t,d){
      t=min(l,max(0,t))
      const i=Math.floor(t),f=t-i,A=p[max(i-1,0)][d],B=p[i][d],C=p[min(l,i+1)][d],D=p[min(l,i+2)][d]
      return B+.5*f*(C-A+f*(2*A-5*B+4*C-D+f*(3*(B-C)+D-A)))
    }
    for(let i=0;i<=rings;i++){
      const t=i*l/rings,x=sample(t,0),y=sample(t,1),z=sample(t,2),
        w=max(.001,sample(t,3)),h=max(.001,sample(t,4)),
        dy=sample(t+.02,1)-sample(t-.02,1),dz=sample(t+.02,2)-sample(t-.02,2),len=hypot(dy,dz)||1
      for(let j=0;j<=sides;j++){
        const b=sy[j]*h/len,n=(i*(sides+1)+j)*3
        a[n]=x+(w+rib[i]*(1+.55*sy[j]))*sx[j];a[n+1]=y+dz*b+rib[i]*max(0,sy[j])*.63;a[n+2]=z-dy*b
      }
    }
    g.attributes.position.needsUpdate=true
    g.computeVertexNormals()
    // Average duplicate vertices across the wrap seam to avoid a specular stripe.
    const n=g.attributes.normal.array
    for(let i=0;i<=rings;i++){
      const j=i*(sides+1)*3,k=j+sides*3
      for(let c=0;c<3;c++)n[j+c]=n[k+c]=(n[j+c]+n[k+c])*.5
    }
    return mesh
  }
}
export function cat(){
  const root=new T.Group(),head=new T.Group(),fur=coat()
  root.add(head)
  const body=loft(root,fur,44,36,1.5,2),tail=loft(root,fur,40,12,.35,1.5)
  const dark=new T.MeshStandardMaterial({color:0x12101b,roughness:.49})
  const light=new T.MeshStandardMaterial({color:0x43404b})
  const iris=new T.MeshStandardMaterial({color:0xecc457,emissive:0xe9a227,emissiveIntensity:.54,roughness:.18,vertexColors:true})
  const earLining=new T.MeshStandardMaterial({vertexColors:true,roughness:.88})
  function shade(mesh,fn){
    const g=mesh.geometry,p=g.attributes.position,col=[]
    for(let i=0;i<p.count;i++)col.push(...fn(p.getX(i),p.getY(i),p.getZ(i),i))
    g.setAttribute('color',new T.Float32BufferAttribute(col,3))
    g.computeVertexNormals()
  }
  const glint=new T.MeshBasicMaterial({color:0xfffedd})
  function oval(parent,m,x,y,z,w,h,d,tilt=0){
    const mesh=new T.Mesh(new T.SphereGeometry(1,w<.05?12:20,w<.05?8:14),m)
    mesh.scale.set(w,h,d);mesh.position.set(x,y,z);mesh.rotation.z=tilt
    parent.add(mesh);return mesh
  }
  // The skull, zygomatic arch, supraorbital ridges and whisker pads
  // share a single surface. The bridge stays broad above the nose leather.
  const skull=loft(head,fur,48,64,.85,.5)([
    [0,.182,0,0,0],[0,.178,0,.088,.094],[0,.16,0,.149,.148],
    [0,.119,0,.18,.18],[0,.075,0,.193,.207],[0,.029,0,.205,.21],
    [0,-.014,0,.231,.205],[0,-.063,0,.219,.193],[0,-.103,0,.187,.175],
    [0,-.134,0,.149,.144],[0,-.149,0,.093,.108],[0,-.15,0,0,0]
  ]).geometry
  const vertices=skull.attributes.position
  const bell=x=>Math.exp(-x*x)
  for(let i=0;i<vertices.count;i++){
    const x=Math.abs(vertices.getX(i)),y=vertices.getY(i),z=vertices.getZ(i)
    const brow=.048*bell((y-.067-.23*(x-.1))/.034)*bell((x-.104)/.077)
    const orbit=.019*bell((y-.027)/.03)*bell((x-.103)/.051)
    const bridge=.116*bell(x/.084)*bell((y+.044)/.089)
    const cheek=.038*bell((x-.149)/.065)*bell((y+.027)/.046)
    const pads=.156*bell((x-.078)/.082)*bell((y+.089)/.058)
    vertices.setZ(i,z-min(1,max(0,-z*8))*(brow-orbit+bridge+cheek+pads))
  }
  skull.computeVertexNormals()
  const jaw=new T.Group();head.add(jaw)
  jaw.position.set(0,-.097,-.082)
  oval(jaw,fur,0,-.042,-.098,.126,.065,.134)
  oval(jaw,light,0,-.059,-.153,.083,.04,.07)
  const nose=loft(head,dark,12,20)([[0,-.016,-.339,0,0],[0,-.023,-.339,.058,.023],
    [0,-.039,-.339,.067,.031],[0,-.057,-.339,.041,.029],[0,-.078,-.339,0,0]])
  const ink=new T.MeshStandardMaterial({color:0x030409,roughness:.85})
  oval(jaw,ink,0,-.001,-.107,.103,.032,.126)
  oval(jaw,new T.MeshStandardMaterial({color:0x713540}),0,.012,-.13,.074,.024,.102)
  const legs=[],ears=[],eyes=[]
  for(const s of [-1,1]){
    oval(head,fur,s*.067,-.094,-.253,.084,.06,.075,-s*.16)
    oval(head,ink,s*.038,-.037,-.364,.019,.009,.007,s*.29)
    oval(head,dark,s*.064,-.135,-.245,.066,.014,.059,s*.12)
    const ear=new T.Group();head.add(ear);ears.push(ear)
    ear.position.set(s*.161,.115,.029)
    // Rounded asymmetrical pinna with folded helix and a hollow concha.
    const shell=loft(ear,earLining,17,24)([
      [s*.032,.113,0,0,0],[s*.032,.105,0,.036,.021],
      [s*.028,.082,0,.058,.034],[s*.019,.044,0,.071,.044],
      [0,.008,0,.074,.046],[-s*.015,-.035,0,.061,.033],
      [-s*.019,-.072,0,0,0]
    ])
    shade(shell,(x,y,z,i)=>{
      const f=bell((x-.016*s)/.046)*bell((y-.038)/.055)*min(1,max(0,-55*z))
      shell.geometry.attributes.position.setZ(i,z+.047*f+s*x*.19)
      const rim=bell((f-.25)/.13)
      return [.018+.041*rim,.018+.026*rim,.027+.03*rim]
    })
    const eye=new T.Group();eyes.push(eye);head.add(eye)
    eye.position.set(s*.105,.028,-.196);eye.rotation.y=-s*.49
    oval(eye,ink,0,0,0,.062,.029,.026,s*.235)
    const lens=oval(eye,iris,0,0,-.011,.038,.021,.025,s*.195)
    shade(lens,(x,y,z,i)=>{
      const r=hypot(x,y),grain=.86+.14*sin(25*Math.atan2(y,x)+4*r)
      lens.geometry.attributes.position.setY(i,y*(1-.37*x*x))
      return [grain,grain,grain*.78]
    })
    oval(eye,ink,-s*.004,0,-.034,.012,.016,.005)
    oval(eye,glint,.003,.008,-.04,.0045,.004,.002)
    // Eyelid follows the cornea and tapers back into the skull.
    const lid=new T.QuadraticBezierCurve3(new T.Vector3(-s*.049,-.007,-.01),
      new T.Vector3(.004*s,.042,-.044),new T.Vector3(.057*s,.028,.008))
    eye.add(new T.Mesh(new T.TubeGeometry(lid,11,.006,6,false),ink))
    const tooth=new T.Mesh(new T.ConeGeometry(.011,.05,10),glint)
    tooth.rotation.x=PI;tooth.position.set(.081*s,-.14,-.247);head.add(tooth)
    for(let j=0;j<4;j++){
      const y=-.08-j*.01
      let curve=new T.QuadraticBezierCurve3(new T.Vector3(s*.093,y,-.315),new T.Vector3(.22*s,y+.025,-.33),new T.Vector3((.272+.029*sin(j))*s,y-.012*j,-.27+j*.016))
      head.add(new T.Mesh(new T.TubeGeometry(curve,7,.0009,3,false),light))
    }
    for(const f of [-1,1]){
      const paw=new T.Group();root.add(paw)
      oval(paw,fur,0,.005,-.015,.087,.071,.116)
      oval(paw,fur,0,.037,.002,.076,.076,.074)
      for(let j=-1.5;j<=1.5;j++){
        oval(paw,fur,j*.044,-.022,-.104+.012*j*j,.032,.048,.062)
        oval(paw,light,j*.044,-.027,-.141+.012*j*j,.008,.009,.031)
      }
      legs.push({s,f,paw,draw:loft(root,fur,29,18,.65,1.25)})
    }
  }
  // Batch static details by material in their local moving frames.
  for(const group of [head,jaw,...ears,...eyes,...legs.map(l=>l.paw)]){
    for(const material of [fur,dark,light,glint,iris,ink]){
      const meshes=group.children.filter(m=>m.material===material)
      if(meshes.length<2)continue
      const combined=mergeGeometries(meshes.map(m=>{
        m.updateMatrix();group.remove(m)
        return m.geometry.applyMatrix4(m.matrix)
      }))
      const mesh=new T.Mesh(combined,material);mesh.castShadow=true;group.add(mesh)
    }
  }
  root.paws=legs.map(l=>l.paw)
  // In chase view the face is occluded by the skull. Retain its outline,
  // the two independently animated ears and the jaw silhouette.
  const rearSkull=oval(head,fur,0,.018,0,.208,.184,.206)
  const hidden=head.children.filter(m=>m!==rearSkull&&!ears.includes(m))
  const pawDetail=[]
  for(const paw of root.paws){
    const detail=paw.children.slice()
    const simple=oval(paw,fur,0,.003,-.038,.091,.078,.142)
    pawDetail.push({detail,simple})
  }
  root.chase=(active)=>{
    for(const m of hidden)m.visible=!active
    rearSkull.visible=active
    for(const {detail,simple} of pawDetail){
      for(const m of detail)m.visible=!active
      simple.visible=active
    }
  }
  root.chase(false)
  let phase=0,crouch=0,air=0,turn=0,swipe=0,land=0,down=0
  let thrust=0,bracing=0,skid=0,pace=0,extension=0
  function smooth(a,b,x){
    const q=min(1,max(0,(x-a)/(b-a)))
    return q*q*(3-2*q)
  }
  root.update=(dt,speed,jump,slide,attack,t,steer=0)=>{
    const roar=Math.pow(sin(PI*(root.roar||0)),2)
    const blend=1-Math.exp(-16*dt), settle=1-Math.exp(-8*dt)
    const mode=speed>0?root.mode:'idle'
    const acc=speed>0?(root.acceleration||0):0
    // The feet follow physical travel. Only weight transfer and articulation
    // lag the speed, so releasing the throttle cannot leave a running cycle.
    thrust+=(min(1,max(0,acc/12))-thrust)*settle
    bracing+=((mode==='brake'||mode==='skid'?1:min(1,max(0,-acc/17)))-bracing)*settle
    skid+=((mode==='skid'?1:0)-skid)*blend
    const target=({idle:0,walk:0,trot:1,gallop:2,sprint:3})[mode]
    pace+=((target??(smooth(1.9,4,speed)+smooth(6,10,speed)+smooth(17,24,speed)))-pace)*settle
    const slow=1-smooth(0,1,pace),run=smooth(1,2,pace),sprint=smooth(2,3,pace)
    const walk=smooth(0,.75,speed)
    extension+=(walk-extension)*blend
    const cadence=min(speed/1.19,1.22+.148*min(7,speed)+.074*max(0,speed-7))
    phase=(phase+dt*cadence)%1
    if(!speed)phase=0
    const pose=root.pose||leap(2)
    // Match the next running stride to the leading forepaw's support phase.
    if(pose.u>.85&&pose.u<1.14)phase=(1.49+(pose.u-1)*flight*cadence)%1
    land=.13*pose.impact+.095*pose.load
    root.hurt=max(0,(root.hurt||0)-dt*2.7)
    down+=((root.dead?1:0)-down)*blend*.34
    crouch+=((slide?1:0)-crouch)*blend
    air=pose.weight
    turn+=(max(-1,min(1,steer))-turn)*blend
    swipe+=((attack?1:0)-swipe)*blend
    const r=tau*phase,g=extension*(1-crouch)*(1-air)*(1-down),
      flex=sin(r)*run*g*(.85+.23*sprint),
      bob=(1-run)*g*(.013+.021*(1-slow))*cos(2*r),
      weight=(1-air)*(1-crouch)*(1-down),
      load=weight*(.052*thrust-.068*bracing),
      drift=weight*(.029*slow*g*sin(r)-.093*skid*turn),
      h=.788-.397*crouch-.51*down-land+.027*roar+.021*sin(3*t)*(1-extension)-.074*root.hurt
       +bob-weight*(.054*bracing+.07*skid+.025*sprint),
      front=h+.019+load-.048*pose.impact+.048*pose.launchUp+.062*g*run*cos(r)+.034*flex,
      back=h-.68*load+.085*pose.impact-.13*pose.pelvis-.048*g*run*cos(r)+.04*flex,
      span=.506+.097*flex+pose.stretch+.072*crouch+.035*weight*sprint,
      x=-.145*turn+drift+.083*root.hurt*sin(t*31)
    body([[x,front+.19,-span-.47,.06,.07],[x,front+.17,-span-.32,.179,.175],
      [x,front+.077,-span-.184,.217,.228],[x,front,-span,.227,.269],
      [x*.72,front-.029,-span*.52,.246,.286],[x*.38,h+.005-.057*flex+.078*pose.pelvis-.026*pose.arc,0,.208,.225],
      [0,back+.028-.06*flex,span*.52,.177,.179],[0,back,span,.219,.246],
      [0,back-.026,span+.139,.179,.18],[0,back-.049,span+.213,.06,.083],[0,back-.053,span+.228,0,0]])
    head.position.set(x,h+.21+load-.047*sprint+.035*pose.impact+.061*roar+.031*g*run*cos(r-.4)-.6*bob+.018*sin(t*2.4)+.09*Number(!!root.win)-.044*Number(!!root.tired),-span-.402)
    head.rotation.set(.055+.305*roar-.82*pose.pitch-.06*pose.arc-.16*root.hurt+.14*swipe+.09*bracing-.056*thrust,-turn*.39-(1-extension)*(-.60+.087*sin(t*.91)),.066*turn)
    jaw.rotation.x=-.035-roar*(.78+.035*cos(t*54))-.075*extension-.102*sprint-.59*swipe-.34*root.hurt-.24*Number(!!root.tired)
    eyes.forEach((e,i)=>{e.scale.y=max(.025,1-Math.pow(max(0,cos(1.72*t+1.3)),380)-down)
      ears[i].rotation.x=.13+.41*extension+.28*sprint+.115*sin(t*5+i)+.26*root.hurt})
    for(const {s,f,paw,draw} of legs){
      const fore=f<0,base=fore?front:back,side=s*(fore?.125:.127)+(fore?x:0),z=f*span
      // Four-beat lateral sequence, diagonal pairs, then asymmetric gallop.
      const lag=(fore?.5-.25*slow:0)+(s>0?.5-.374*run:0)
      const cycle=(phase+lag)%1
      const contact=min(.49+.15*slow-.25*run,1.51*cadence/max(.01,speed))
      const swing=max(0,(cycle-contact)/(1-contact))
      const stride=min(.755,speed*contact/(2*max(.01,cadence)))
      const reach=cycle<contact?cycle/contact*2-1:cos(PI*swing)
      const slash=fore&&s===1?swipe:0
      let py=.065+g*(.19-.09*slow+.167*run+.04*sprint)*(1-.9*skid)*sin(PI*swing)+air*.26+.35*slash,
        pz=z+g*(reach*stride*(1-.7*skid)-f*.097*flex-.115*bracing+.056*thrust)+(1-extension)*s*(fore?.089:-.152)+f*(.34*air+.29*crouch+.27*down)-.51*slash,
        px=side+s*(.028+.074*skid+.035*bracing+.11*down+.093*slash+.021*sin(PI*swing)*g)
      let angle=-.57*g*sin(PI*swing)*max(0,reach)
      if(air>0){
        const target=pawTarget(pose,fore,s)
        const a=fore?air*(1-.82*pose.pelvis):air
        py+=a*(target.y-py)
        pz+=a*(z+target.z-pz)
        angle+=a*(target.angle-angle)
      }
      // Project each stance onto terrain, then solve both limb segments from the adjusted paw.
      const m=root.matrix.elements
      const gx=m[12]+px*m[0]+pz*m[8], gz=m[14]+px*m[2]+pz*m[10]
      const slope=ground(gx,-gz)-ground(m[12],-m[14])-px*m[1]-pz*m[9]
      py+=min(.105,max(-.105,slope))*(1-air)
      paw.side=s
      paw.cycle=cycle;paw.cadence=cadence;paw.fore=fore;paw.stride=stride
      paw.stance=cycle<contact
      paw.position.set(px,py,pz);paw.rotation.x=angle
      const dy=base-py,dz=pz-z,len=hypot(dy,dz)||1,
        bend=min(.245,sqrt(max(.002,(fore?.145:.167)-.25*len*len)))*-f*(1-(fore?.54*pose.dive:.31*pose.arc)),
        ky=base-dy*.53+bend*dz/len,kz=z+dz*.53+bend*dy/len,
        w=fore?.124:.146,
        scapula=z+dz*.19, lift=.04*g*sin(PI*swing),anchor=base+lift,
        jointZ=pz+(kz-pz)*.4+(fore?.013:.132),
        jointY=py+(ky-py)*.47
      draw([[side*.8,anchor+.206,scapula,0,0],
        [side*.94,anchor+.132,scapula,w*.63,w*.84],
        [side,anchor+.061,scapula,w*.93,w*1.22],
        [side,base-.032,scapula,w*1.02,w*1.35],
        [side+s*.013,(base+ky)*.5,(scapula+kz)*.5,w*.93,w*1.21],
        [px,ky,kz,.084,fore?.096:.114],
        [px,jointY,jointZ,.063,fore?.075:.082],
        [px,py+(jointY-py)*.47,pz+(jointZ-pz)*.47,.055,.059],
        [px,py+.048,pz+.013,.071,.068],
        [px,py,pz,.058,.058],[px,py-.044,pz,0,0]])
    }
    let points=[]
    for(let j=0;j<=16;j++){
      const a=j/16,w=(.063-.033*a)*(j===16?.08:1)
      points.push([a*(.32*sin(t*2.3-a*3)+turn*(.61+.36*skid)+.12*run*sin(r-a*4)),max(.072,back+.055-.63*(1-extension)*sin(a*2.32)+a*(.124*sin(t*4-a*5)-.18*extension+.22*bracing+.12*air)+pose.tail(a)),span+.139+a*(1.18+.27*extension-.19*pose.arc)-.41*(1-extension)*a**3,w,w])
    }
    tail(points)
  }
  root.update(0,0,0,false,false,0,0)
  return root
}
