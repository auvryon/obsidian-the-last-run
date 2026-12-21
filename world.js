import {polarSky} from './aurora.js'
import rockURL from './rock.webp'
import * as T from 'three'
const {sin,cos,abs,max,min}=Math
export function ground(x,d){
  return .94*sin(.044*d)+.28*sin(.091*d+.28*x)+.085*sin(.65*x+.14*d)
}
function terrain(x,d){
  const a=max(0,abs(x)-5.7)
  return ground(x,d)+min(a*.46,16)*(.59+.39*sin(x*.099+.64*sin(.09*d)+d*.056)+.19*cos(.15*x-.078*d))-.38*min(a,2)
}
const fullNoise=`
float h(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973)); a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){return n(p)*.54+n(2.11*p)*.25+n(4.2*p)*.13+n(8.4*p)*.08;}
`
export function world(scene,seed=12,software=false){
  const noise=software?fullNoise.replace(/float fb.*?}/,"float fb(vec2 p){return n(p)*.66+n(p*2.11)*.34;}"):fullNoise
  // Rasterize contact shade into a rolling ground-space atlas. A single texture
  // lookup combines all static props, including on devices without shadow maps.
  const occlusion=new Uint8Array(256*896)
  const atlas=new T.DataTexture(occlusion,256,896,T.RedFormat)
  atlas.minFilter=atlas.magFilter=T.LinearFilter
  const U={winter:{value:0},shadeAtlas:{value:atlas},shadeOrigin:{value:0},jungle:{value:0},flash:{value:0},contact:{value:new T.Vector4()},clockS:{value:0},horizon:{value:new T.Color()},zenith:{value:new T.Color()},storm:{value:0},green:{value:0},pathD:{value:0}}
  const sky=new T.Mesh(new T.SphereGeometry(1,24,16),new T.ShaderMaterial({
    uniforms:U,depthWrite:false,side:T.BackSide,vertexShader:`varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader:`varying vec3 v;uniform vec3 horizon,zenith;uniform float clockS,storm,green,pathD,flash;
    ${noise}
    uniform float winter;
    ${polarSky}
    void main(){
      vec3 r=normalize(v);
      if(winter>.5){
        gl_FragColor=vec4(polar(r),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        return;
      }
      float y=r.y, d=distance(r,normalize(vec3(.209,.149,-1.)));
      float altitude=max(y,0.);
      vec3 glow=mix(vec3(1.2,.38,.105),horizon,green);
      vec3 col=mix(glow,zenith*.66,1.-exp(-altitude*6.3));
      vec2 p=r.xz/(max(0.,y)+.12)*vec2(1.2,3.8)+clockS*.014;
      float cloud=smoothstep(.46,.76,fb(p+fb(p*1.5)));
      float cirrus=fb(p*vec2(1.45,2.15)+cloud*.81);
      vec3 cloudLight=mix(vec3(.22,.128,.16),vec3(1.68,.87,.42),smoothstep(.28,.63,cirrus+.22*exp(-d*6.)));
      col=mix(col,cloudLight,.84*cloud);
      col+=vec3(.8,.37,.14)*smoothstep(.51,.78,cirrus)*(1.-cloud)*.63;
      if(storm>.01){
        float bolt=.39-r.x+.11*n(vec2(y*17.,4.))+.02*n(vec2(y*102.,3.));
        col=mix(col,horizon*(.33+cloud),storm*.72);
        col+=vec3(.78,.87,1.)*flash*(exp(-abs(bolt)*9.)+.008/(.001+abs(bolt)));
      }
      vec2 delta=r.xy-vec2(.202,.144);
      float shaft=n(vec2(atan(delta.y,delta.x)*12.+clockS*.05,2.));
      col+=vec3(1.,.7,.42)*shaft*.41*exp(-d*3.);
      col+=vec3(1.,.62,.225)*(.026/(d+.021)+.65*exp(-9.*d)+10.*(1.-smoothstep(.031,.033,d)))*(1.-storm*.9);
      for(int i=0;i<3;i++){
        float k=float(i);
        vec2 a=vec2(atan(r.x,-r.z)*4.+k*36.,pathD*(.0006+k*.0006));
        float ridge=.025+(.33-.055*k)*pow(fb(a)+.035*n(18.*a),1.6)-.021*k;
        float lit=smoothstep(-.016,.052,fb(a+.08)-fb(a));
        float ledge=n(vec2(a.x*9.,k+7.));
        float mesa=.046+.069*smoothstep(.48,.56,ledge)+.019*fb(a*8.);
        ridge=mix(ridge,max(ridge*.74,mesa-.022*k),.78*(1.-green));
        vec3 rock=mix(vec3(.25,.085,.066),vec3(.023,.163,.122),green);
        vec3 m=mix(rock*(.64+.69*lit),glow,.56-.209*k);
        m*=.89+.15*n(vec2(y*370.,a.x))+.11*lit;
        m+=vec3(.66,.26,.085)*exp(-5.*d);
        m+=glow*.25*exp(-abs(y)*33.);
        col=mix(col,m,1.-smoothstep(ridge-.002,ridge,y));
      }
      col=mix(horizon,col,smoothstep(-.052,.039,y));
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  }))
  sky.renderOrder=10; sky.frustumCulled=false;scene.add(sky)
  scene.fog=new T.FogExp2(0xffc593,.012)
  const sand=software?new T.MeshBasicMaterial():new T.MeshStandardMaterial({roughness:.93})
  sand.onBeforeCompile=s=>{
    Object.assign(s.uniforms,U)
    s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=position;')
    s.fragmentShader='varying vec3 wp; uniform sampler2D shadeAtlas; uniform float shadeOrigin,winter; uniform float green,pathD,jungle,storm,clockS,flash; uniform vec4 contact;\n'+noise+s.fragmentShader.replace('#include <color_fragment>',`
      vec2 p=wp.xz;
      vec2 local=p-vec2(contact.x,-pathD);
      float c=cos(contact.z),s=sin(contact.z);
      vec2 q=mat2(c,s,-s,c)*local;
      diffuseColor.rgb*=1.-.77*exp(-dot(q*q,vec2(5.,1.3)))/(1.+contact.y*2.);
      float f=fb(p*.32);
      float w=dot(p,vec2(11.,28.))+f*18.+3.*n(p*1.5);
      float ridgeWave=sin(w)*.088+sin(2.*w)*.047;
      float ripple=ridgeWave*(1.-green)*(1.-smoothstep(.8,3.8,fwidth(w)));
      float edge=smoothstep(3.5,7.5,abs(p.x)+3.*(f-.5));
      float g=h(floor(p*210.));
      float closeD=1.-smoothstep(3.,17.,distance(wp,cameraPosition));
      diffuseColor.rgb*=.79+.38*f+.14*n(.07*p)+closeD*(ripple+(g-.5)*.28);
      diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.69,.48,.39),vec3(.17,.46,.21),green),edge);
      float sandPatch=n(p*vec2(.16,.078)+f*.32);
      diffuseColor.rgb*=mix(.71,1.13,sandPatch);
      vec2 coord=vec2(.5+p.x/64.,(-p.y-shadeOrigin)/224.);
      float occlusion=texture2D(shadeAtlas,coord).r*(1.-smoothstep(26.,32.,abs(p.x)));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.18,.23,.34),occlusion);
      if(winter>.5){
        vec3 snow=mix(vec3(.27,.43,.75),vec3(.86,.97,1.),.3+.62*f-.21*edge);
        snow*=.77+.31*sandPatch+closeD*(.028*sin(w*.42)+.22*(g-.5));
        float wash=.5+.5*sin(p.x*.52+sin(p.y*.28)+clockS*.32+f*3.);
        snow*=mix(vec3(.79,.82,1.08),vec3(.72,1.07,1.),wash);
        snow*=1.-.7*occlusion;
        snow*=1.-.78*exp(-dot(q*q,vec2(5.,1.3)))/(1.+contact.y*2.);
        diffuseColor.rgb=snow+closeD*1.8*smoothstep(.996,1.,g);
      }else{
      float wind=n(vec2(.29*p.x+.065*p.y,p.y*.066)+f*.28);
      diffuseColor.rgb*=mix(vec3(.67,.51,.44),vec3(1.26,1.15,.99),smoothstep(.15,.84,wind)*(1.-green)+green*.64);
      float gravel=smoothstep(.62,.87,n(p*vec2(1.6,2.3)+f))*(.18+.72*edge);
      diffuseColor.rgb*=1.-gravel*(.33+closeD*.57*g);
      diffuseColor.rgb*=1.-.25*smoothstep(.53,.9,f)*smoothstep(2.1,4.6,abs(p.x));
      if(green>0.){
        float dappling=smoothstep(.36,.73,n(p*.55+clockS*.065)+.49*(f-.5)+.21*n(p*4.));
        diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.27,.42,.5),vec3(1.35,1.22,.89),dappling),green*.33+.66*jungle);
        diffuseColor.rgb*=1.+(n(p*7.)-.5)*green*closeD*.57;
      }
      if(storm>.01)diffuseColor.rgb*=1.+flash*.8-.35*storm*n(p*.29-vec2(clockS*1.7,clockS*.2));
      }
    `)
  }
    // SwiftShader: interpolate diffuse light from terrain vertices; keep all
    // ground-space material details and contact shadows in the fragment stage.
    if(software){
      const setup=sand.onBeforeCompile
      sand.onBeforeCompile=s=>{
        setup(s)
        s.vertexShader='varying vec3 bakedLight; uniform float storm,winter;\n'+s.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          float key=max(0.,dot(normal,normalize(vec3(16.,18.,-20.))));
          bakedLight=mix(vec3(.59,.51,.48)+vec3(1.03,.78,.47)*key*(1.-storm*.72),vec3(.53,.72,.98)*(.61+.61*key),winter);
        `)
        s.fragmentShader='varying vec3 bakedLight;\n'+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight*=bakedLight;\n#include <opaque_fragment>')
      }
    }
  const chunks=[]
  const X=software?48:96,Y=software?24:48
  const lateral=Float32Array.from({length:X+1},(_,i)=>{
    const u=i*2/X-1
    return u*17+u**5*153
  })
  // Interpolate the two triangles actually rendered by PlaneGeometry instead
  // of the analytical height field, especially important on steep dune edges.
  function surface(x,d){
    let i=0,j=X
    while(j-i>1){const m=(i+j)>>1;if(lateral[m]<=x)i=m;else j=m}
    const left=lateral[i],right=lateral[j],u=(x-left)/(right-left)
    const row=d*Y/32,lo=Math.floor(row)*32/Y,hi=lo+32/Y,v=row-Math.floor(row)
    const a=terrain(left,lo),b=terrain(right,hi)
    return u>v?a*(1-u)+b*v+terrain(right,lo)*(u-v):a*(1-v)+b*u+terrain(left,hi)*(v-u)
  }
  function shade(x,d,rx,rz,opacity){
    const cx=128+4*x,cz=4*(d-U.shadeOrigin.value)
    rx=max(1.3,4*rx);rz=max(1.3,4*rz)
    const x1=min(256,Math.ceil(cx+rx)),z1=min(896,Math.ceil(cz+rz))
    for(let z=max(0,Math.floor(cz-rz));z<z1;z++){
      const row=1-((z+.5-cz)/rz)**2
      for(let i=max(0,Math.floor(cx-rx));i<x1;i++){
        const k=z*256+i, f=row-((i+.5-cx)/rx)**2
        if(f>0)occlusion[k]=max(occlusion[k],opacity*f*f)
      }
    }
  }
  for(let k=0;k<8;k++){
    const geo=new T.PlaneGeometry(1,1,X,Y)
    const obj=new T.Mesh(geo,sand); obj.receiveShadow=true;obj.frustumCulled=false
    chunks.push(obj);scene.add(obj)
  }
  // Shared instance pools for the visible range
  const cliff=new T.TextureLoader().load(rockURL)
  cliff.wrapS=cliff.wrapT=T.MirroredRepeatWrapping
  cliff.anisotropy=software?1:2
  const pools=[],dummy=new T.Object3D(),tint=new T.Color()
  function pool(geo,cap,shadow=true,leaves=false,plain=false){
    const Material=software?T.MeshLambertMaterial:T.MeshStandardMaterial
    const mat=new Material({side:leaves?T.DoubleSide:T.FrontSide})
    if(leaves){
      mat.roughness=.57
      mat.onBeforeCompile=(s=>{
        Object.assign(s.uniforms,U)
        s.vertexShader='varying vec2 blade; uniform float clockS;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nblade=uv; transformed.x+=.072*position.z*sin(clockS*2.+instanceMatrix[3].x+position.z);')
        s.fragmentShader='varying vec2 blade;\n'+s.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          float lateral=abs(blade.x-.5);
          float rib=fract(blade.y*18.+lateral*2.96);
          if(lateral>.16 && rib<.048+max(0.,lateral-.38)*1.37)discard;
          diffuseColor.rgb*=.47+blade.y*.55+rib*.17+.29*lateral+(.48*exp(-100.*lateral));
        `)
      })
    }
    if(!leaves&&!plain)mat.onBeforeCompile=s=>{
      s.uniforms.cliff={value:cliff}
      s.vertexShader='varying vec3 rockPos; varying float topY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntopY=position.y;rockPos=(instanceMatrix*vec4(position,1.)).xyz;')
      s.fragmentShader='uniform sampler2D cliff; varying vec3 rockPos; varying float topY;\n'+noise+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 uvR=vec2(rockPos.x+rockPos.z*.68,rockPos.y*3.);
        vec3 grit=texture2D(cliff,vec2(rockPos.x*.17+rockPos.z*.173,rockPos.y*.19)).rgb;
        float a=grit.r;
        diffuseColor.rgb*=clamp(.25+grit.g*1.85,.45,1.66);
        float strata=smoothstep(.23,.81,n(uvR*vec2(.23,1.8)+a));
        diffuseColor.rgb*=(.49+.38*strata+.38*a+.28*grit.g)*(.49+.61*smoothstep(-.44,.41,topY));
        diffuseColor.rgb*=mix(vec3(.69,.55,.47),vec3(1.),smoothstep(.04,.26,abs(fract(uvR.y*.48+a*.6)-.5)));
      `)
    }
    const mesh=new T.InstancedMesh(geo,mat,cap)
    mesh.frustumCulled=true;mesh.castShadow=shadow;mesh.receiveShadow=true
    scene.add(mesh);pools.push(mesh)
    return (x,y,d,a,b,c,color,rot=0,slope=0,lean=0)=>{
      if(mesh.count>=cap)return
      if(styleQ===0&&cameraAhead){
        const ahead=d-last*32-32
        const radius=max(a,b,c)
        if(ahead < -7-radius || abs(x)>max(0,ahead+7)*1.55+radius*1.5+7 || radius<.003*ahead)return
      }
      dummy.position.set(x,y,-d);dummy.scale.set(a,b,c);dummy.rotation.set(slope,rot,lean,'YXZ');dummy.updateMatrix()
      mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,tint.set(color))
    }
  }
  const stone=new T.SphereGeometry(1,software?9:14,software?6:10)
  let attr=stone.attributes.position
  for(let i=0;i<attr.count;i++){
    let x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i),f=.91+.133*sin(x*6+y*7+z*4)+.067*cos(z*11-y*5)-.11*y
    attr.setXYZ(i,x*f+.13*y,Math.tanh(y*1.32)*.99+x*.14+.06*sin(z*7),z*f)
  }
  stone.computeVertexNormals()
  const nearRock=pool(stone,760), farRock=pool(new T.IcosahedronGeometry(.91,0),960)
  const rock=(x,y,d,a,...rest)=>(styleQ===0&&a<.65?farRock:nearRock)(x,y,d,a,...rest), column=pool(new T.CylinderGeometry(.78,1,1,10),740),block=pool(new T.BoxGeometry(),450)
  const leafGeo=new T.PlaneGeometry(1,1,2,8)
  attr=leafGeo.attributes.position
  for(let i=0;i<attr.count;i++){
    const x=attr.getX(i),z=.5-attr.getY(i)
    attr.setXYZ(i,x*(.03+sin(z*3.14)),z*(1.25-z*1.48)-abs(x)*.22+(i%2)*.034,z)
  }
  leafGeo.computeVertexNormals()
  const leaf=pool(leafGeo,4500,false,true)
  const crowns=pool(stone,390,false)
  const brush=pool(new T.ConeGeometry(.077,1,3),3900,false)
  // Staggered boughs with an uneven skirt under a thinner layer of snow.
  const fir=new T.ConeGeometry(1,1,30,3,true)
  const branch=fir.attributes.position
  for(let i=0;i<branch.count;i++){
    const k=i%31%30, f=.83+.13*sin(39*k)+.08*cos(k*8)+.15*(k%2)
    const span=.5-branch.getY(i), width=f*(.65+.35*span)
    branch.setXYZ(i,branch.getX(i)*width,branch.getY(i)-(f-.83)*span*.87,branch.getZ(i)*width)
  }
  fir.computeVertexNormals()
  const bough=pool(fir,1800,false,false,true),drift=pool(stone,420,true,false,true)
  function polarSide(i,side,r){
    const zone=(i*32+12000)%12000/2000|0
    for(let j=0;j<20;j++){
      const d=32*(i+r()),x=side*(6.8+22*r()**2),y=surface(x,d)
      const a=min(abs(x)-5.75,.35+r()**3*3),h=a*(zone===1?2.7:.78)
      drift(x,y,d,a,h,a,0x425979)
      drift(x,y+h*.49,d,a*.97,h*.56,a*.98,0xeafaff)
      shade(x,d,a*1.5,a*1.5,.76)
      if(zone===2&&j<5)block(x,y+2,d,1,5+r()*5,1,0x85c7ec,.3,0,.12*side)
    }
    for(let j=0;j<[8,3,4,7,5,15][zone];j++){
      const d=32*(i+r()),x=side*(7.6+r()*16),y=surface(x,d),h=2.3+5*r()
      column(x,y+h*.24,d,h*.036,h*.62,h*.036,0x282e47)
      shade(x,d,h*.39,h*.32,.8)
      for(let k=0;k<4;k++){
        const w=h*(.255-.047*k),b=y+h*(.32+.175*k),rot=r()*6
        bough(x,b,d,w,h*.42,w,0x123549,rot)
        bough(x,b+h*.038,d,w*.92,h*.41,w*.92,k%2?0xb7d9f2:0xe3f7ff,rot+.036)
      }
    }
  }
  function populate(start,reg){
    occlusion.fill(0)
    U.shadeOrigin.value=start*32
    atlas.needsUpdate=true
    for(const m of pools)m.count=0
    for(let i=start;i<start+[4,6,7,7][styleQ];i++){
      let state=(seed+i*373741)>>>0
      function r(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
      const canyon=max(0,1-abs(reg-1)), ruins=max(0,1-abs(reg-2)),lush=max(0,reg-3)
      for(let side of [-1,1]){
        state=(seed+i*373741+side*968412)>>>0
        if(U.winter.value){polarSide(i,side,r);continue}
        for(let j=0;j<34;j++){
          let d=32*(i+r()),x=side*(6.6+26*r()**2),y=surface(x,d)
          let a=min(abs(x)-5.9,.11+r()**4*5)
          const hStone=(.61+1.45*r())*a
          shade(x,d,1.63*a,1.49*a,254)
          shade(x-hStone*.51,d-hStone*.64,1.45*a,1.44*a,163)
          rock(x,y-.24*hStone,d,a,hStone,a*(.69+.25*sin(d)),r()>.5?(lush>.7?0x544634:0x994d30):(lush>.7?0x534b37:0xb57044),r()*6,r()*.61-.22,r()*.47-.21)
          if(j<[6,13,17,21][styleQ]){
            for(let k=0;k<9;k++){
              let h=.24+.59*r()
              brush(x,y+.11*h,d,h,h*1.34,h,lush>.65?(k%2?0x728326:0x395b19):k%2?0xe3b05e:0x9a5c26,r()*6,r()*1.18)
            }
          }
          if(j<5){
            let h=2+r()*10+20*canyon
            let bx=side*(18+(1-canyon)*25+r()*17)
            for(let k=0;k<3;k++){
              const offset=(k-1)*3.4
              const depth=d+offset, height=h*(k===1?1.12:.45+r()*.54)
              const width=5+r()*5
              rock(bx+offset*.46,-1.8,depth,width,height,width*.91,lush>.55?0x464f38:[0x924029,0xa95133,0xb45e37][k],r()*6,r()*.17)
            }
          }
        }
        // Clusters of wind-scoured gravel and low plants extend into the route.
        state=(seed+i*5237+side*1967)>>>0
        for(let j=0;j<(styleQ?11:7);j++){
          const d=(i+r())*32,x=side*(3.8+r()*3.8)
          if(i-start>3)continue
          for(let k=0;k<5;k++){
            const a=.036+r()**3*.153,b=x+r()-.5,z=d+r()*1.3
            farRock(b,surface(b,z)-.015,z,a,.53*a,a*.8,lush>.8?0x605546:r()>.5?0xae6f42:0x74432d,r()*4)
            shade(b,z,a*1.86,a*1.44,234)
          }
          if(abs(x)<5.1)continue
          const y=surface(x,d)
          shade(x,d,.76,.85,186)
          for(let k=0;k<8;k++){
            const a=k*2.4,len=(.25+r()*.61)*(1+lush*.37)
            if(lush>.6)leaf(x,y-.045,d,len*.32,len,len,[0x649d32,0x376d13,0x8ca52d,0x1d633b][k%4],a,-.33-r()*.83)
            else brush(x,y+.07,d,.48,len,.53,k%2?0xb48033:0x7a5425,a,r())
          }
        }
        state=(seed+i*13371+side*2711)>>>0
        if(ruins>.015)for(let j=0;j<4;j++){
          let d=i*32+j*8,x=side*8.7,h=(j===0?10:3+6*r())*ruins
          const lean=side*(j===0?0:r()*.12)
          column(x+sin(lean)*(h+4)*.5,h*.5-2,d,1,h+4,0.99,0xc8824e,0,0,lean)
          shade(x,d,2,2,242)
          shade(x-h*.31,d-h*.35,2+h*.35,2+h*.46,169)
          for(let k=0;k<4;k++)block(x,h-k*.24,d,2.6-k*.31,.23,2.6-k*.31,k===2?0x417775:0xe2a85f)
          if(j===0&&side===1&&ruins>.42)block(0,h+.8,d,20,1.55,2.55,0xb57143)
        }
        state=(seed+i*74633+side*13741)>>>0
        if(lush>.01)for(let j=0;j<Math.ceil(lush*8);j++){
          const x=side*(7+r()*19),d=(i+r())*32,y=surface(x,d),h=(3+r()*8)*min(1,lush)*(j%3?1:.15)
          const rad=h*.04
          shade(x,d,.74+rad,.74+rad,244)
          shade(x-h*.56,d-h*.67,1+h*.41,1+h*.42,158)
          column(x,y+h*.5-.5,d,rad,h+1,rad,0x704426)
          for(let k=0;k<14;k++){
            const len=min(5.8,1.2+h*.45)*(.74+r()*.5)
            leaf(x,y+h,d,len*(.22+.12*max(0,lush-1)),len,len,[0x45842d,0x236233,0x859e2d,0x185538][k%4],k*2.4,r()*.94-.54)
          }
        }
        // Old-growth forest: buttress roots, climbing vines and interlocking crowns
        const forest=max(0,lush-1)
        state=(seed+i*53221+side*83117)>>>0
        if(forest>.01)for(let j=0;j<5;j++){
          const x=side*(9+11*r()),d=(i+(j+r())*.2)*32,y=surface(x,d)
          const h=(10+10*r())*forest, radius=(.56+1.17*r())*forest
          shade(x,d,radius*2.5,radius*2.7,246)
          shade(x-h*.45,d-h*.45,h*.58,h*.56,145)
          column(x,y+h*.5-1,d,radius,h+2,radius,0x493025,0,0,side*.084)
          for(let k=0;k<3;k++){
            const a=k*2.1
            column(x+cos(a)*radius,y+radius,d+sin(a)*radius,radius*.41,4*radius,radius*.46,0x442c24,a,0,.55)
            column(x+cos(a)*3,y+h*.72,d+sin(a)*3,.044,h*.46,.046,0x325123)
          }
          for(let k=0;k<5;k++){
            const a=k*2.4
            crowns(x+cos(a)*4,y+h+r()*4,d+sin(a)*4,forest*6,forest*4,forest*5,[0x315923,0x246240,0x37682a,0x438333,0x195439][k],a)
          }
        }
      }
    }
    for(const m of pools){
      m.visible=m.count>0
      if(!m.visible)continue
      m.computeBoundingSphere()
      m.instanceMatrix.needsUpdate=true
      if(m.instanceColor)m.instanceColor.needsUpdate=true
    }
  }
  const water=new T.Mesh(new T.PlaneGeometry(100,200,1,1).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms:U,vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 p;uniform float clockS;uniform vec3 horizon;${noise}
    void main(){
      if(abs(p.x)<6.)discard;
      float f=n(p.xz*vec2(1.,6.)+clockS*.53);
      float a=pow(1.-abs(normalize(cameraPosition-p).y),3.);
      vec3 c=mix(vec3(.01,.34,.29),horizon*.89,a*.68+f*.22)+pow(f,13.)*.69;
      gl_FragColor=vec4(mix(c,horizon,smoothstep(22.,78.,distance(cameraPosition,p))),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  }))
  scene.add(water)
  const dustGeo=new T.BufferGeometry(),pos=new Float32Array(1800)
  for(let k=0;k<pos.length;k++)pos[k]=sin(k*74.123)*4356%1
  dustGeo.setAttribute('position',new T.BufferAttribute(pos,3))
  const dust=new T.Points(dustGeo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:U,
    vertexShader:`uniform float pathD,clockS,storm,winter; varying float a;
    void main(){
      vec3 p=vec3(mod(position.x*12.+clockS*(1.5+storm*8.),24.)-12.,position.y*5.+4.+sin(clockS+position.x*6.),mod(position.z*16.+pathD,32.)-26.-pathD);
      if(winter>.5)p.y=mod(position.y*11.-clockS*(1.1+.48*position.x),11.)-2.;
      vec4 v=viewMatrix*vec4(p,1.);
      a=(.33+.36*winter+storm*.47)*(1.-smoothstep(8.,26.,-v.z))*smoothstep(.3,2.,-v.z);
      gl_PointSize=clamp((15.+5.*winter)/(-v.z),1.,7.);gl_Position=projectionMatrix*v;
    }`,
    fragmentShader:`uniform float winter; varying float a; void main(){gl_FragColor=vec4(mix(vec3(1.,.83,.4),vec3(.84,.96,1.),winter),a*(1.-smoothstep(.12,.5,length(gl_PointCoord-.5))));}`
  }))
  dust.frustumCulled=false;scene.add(dust)
  const palette=[
    [0xffc18b,0xff9e75,0xffbd86,0xbc7952,0xffe8be,0xbbe5c5],
    [0x357fa7,0x6d5473,0x647790,0x654637,0x359fa7,0x277384],
    [0xe8a559,0xca6a3d,0xe89950,0xac6335,0xc0aa60,0x87643e]
  ].map(a=>a.map(v=>new T.Color(v)))
  let cameraAhead=true,styleQ=1,last=-99,style=-1
  return (d,t,reg,camera,cat,variant,quality,intense=true,winter=false)=>{
    if(U.winter.value!==+winter){last=-99;U.winter.value=+winter}
    U.contact.value.set(cat.position.x,cat.position.y-ground(cat.position.x,d),cat.rotation.y,0)
    dustGeo.setDrawRange(0,intense&&winter?600:intense?[140,340,480,600][quality]:60)
    if(variant!==seed||styleQ!==quality){seed=variant;styleQ=quality;last=-99}
    cameraAhead=camera.position.z>=-d
    let base=Math.floor(d/32)-(camera.position.z < -d ? 4 : 1)
    const ix=Math.min(4,Math.floor(reg))
    ;[U.horizon.value,U.zenith.value,sand.color].forEach((color,i)=>color.copy(palette[i][ix]).lerp(palette[i][ix+1],reg-ix))
    U.clockS.value=t;U.pathD.value=d
    U.storm.value=max(0,1-abs(reg-3));U.green.value=min(1,max(0,reg-3))
    U.jungle.value=max(0,reg-4)
    const burst=t%11.53
    U.flash.value=Number(intense)*U.storm.value*(Math.exp(-17*burst)+.7*Math.exp(-35*abs(burst-.23)))
    if(winter){U.horizon.value.set(0x536e9d);U.flash.value=0}
    scene.fog.color.copy(U.horizon.value).multiplyScalar(1+.52*U.flash.value)
    scene.fog.density=(quality?.012:.017)+(.019+.003*sin(t*1.65))*U.storm.value+.004*U.green.value+.005*U.jungle.value
    sky.position.copy(camera.position)
    water.visible=!winter&&reg>3;water.position.set(0,-.35-4*(1-U.green.value),-d-60)
    if(last!==base||style!==Math.round(reg*12)){
      last=base;style=Math.round(reg*12)
      populate(base,reg)
      for(let j=base;j<base+chunks.length;j++){
        const obj=chunks[(j+8)%8]
        obj.visible=j-base<(quality?8:5)
        if(obj.chunk===j)continue
        obj.chunk=j
        const p=obj.geometry.attributes.position
        for(let b=0;b<=Y;b++)for(let a=0;a<=X;a++){
          let x=lateral[a],z=(j+1-b/Y)*32
          p.setXYZ(b*(X+1)+a,x,terrain(x,z),-z)
        }
        p.needsUpdate=true;obj.geometry.computeVertexNormals()
      }
    }
  }
}
