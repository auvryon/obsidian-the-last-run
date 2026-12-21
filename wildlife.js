import * as T from 'three'
// A small flock glides across the route, with separate elbow and wing-tip motion.
export function wildlife(scene){
 const geo=new T.BufferGeometry(), pos=new T.BufferAttribute(new Float32Array(7*12*3),3)
 geo.setAttribute('position',pos)
 const birds=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x312225,side:T.DoubleSide}))
 birds.frustumCulled=false;scene.add(birds)
 const falls=new T.Group()
 const cliff=new T.Mesh(new T.IcosahedronGeometry(1,2),new T.MeshStandardMaterial({color:0x514735,roughness:1}))
 cliff.scale.set(6,11,6);cliff.position.set(5,-1,0)
 const water=new T.Mesh(new T.PlaneGeometry(4.7,10,12,20),new T.ShaderMaterial({
   uniforms:{time:{value:0}},side:T.DoubleSide,transparent:true,depthWrite:false,
   vertexShader:`varying vec2 v;void main(){v=uv;vec3 p=position;p.z=2.8*(1.-uv.y*uv.y)+.2*sin(p.x*8.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
   fragmentShader:`uniform float time;varying vec2 v;
   void main(){
    float f=sin(v.x*173.+sin(v.x*38.)*4.)*.19+sin(64.*v.y+time*26.+v.x*144.)*.08;
    float a=smoothstep(.0,.2,min(v.x,1.-v.x))*(.74+f);
    gl_FragColor=vec4(mix(vec3(.29,.7,.7),vec3(1.),.52+f+.3*(1.-v.y)),a);
    #include <colorspace_fragment>
   }`
 }))
 water.position.y=4.25;water.rotation.y=-Math.PI/2
 falls.add(cliff,water);scene.add(falls)
 return (d,t,reg,winter)=>{
   if(winter){birds.visible=falls.visible=false;return}
   birds.visible=reg<2.65||reg>3.6
   let j=0
   for(let i=0;i<7;i++){
     const x=32*Math.sin(.13*t)+i*1.84-5,y=9+.71*Math.sin(t*.86+i)+i*.33,z=-d-53-Math.abs(i-3)*3
     for(let s of [-1,1]){
       const a=t*5.6+i*2.5,k=.13+Math.sin(a)*.35*Math.max(0,Math.sin(.8*t+i))
       const mid=x+s*.51,tip=x+s*(1.06-k*k)
       pos.setXYZ(j++,x,y,z-.23);pos.setXYZ(j++,x,y,z+.28);pos.setXYZ(j++,mid,y+k,z-.08)
       pos.setXYZ(j++,mid,y+k,z-.08);pos.setXYZ(j++,x,y,z+.28);pos.setXYZ(j++,tip,y+1.4*k-.12+.14*Math.sin(a-.64),z+.21)
     }
   }
   pos.needsUpdate=true
   const index=Math.floor((d+106)/120),side=index%2?1:-1
   falls.visible=reg>3.8
   if(falls.visible){
     falls.position.set(side*13,-.3,-index*120);falls.rotation.y=side>0?0:Math.PI
     water.material.uniforms.time.value=t
     water.scale.y=Math.min(1,Math.max(.01,(106-(index*120-d))*.06))
   }
 }
}
