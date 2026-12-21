import * as T from 'three'
// A single fullscreen triangle, only enabled on accelerated devices. Blur
// increases at the frame edge so the animal and central hazards stay sharp.
export function speedPass(renderer,software){
 let target,mesh
 const size=new T.Vector2(),screen=new T.Scene(),lens=new T.Camera()
 const uniforms={frame:{value:null},push:{value:0},heat:{value:0},time:{value:0}}
 function setup(){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
   mesh=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 v;void main(){gl_Position=vec4(position,1.);v=position.xy*.5+.5;}',
    fragmentShader:`varying vec2 v;
    uniform sampler2D frame;
    uniform float push,heat,time;
    void main(){
      vec2 ray=v-vec2(.5,.52);
      float edge=smoothstep(.18,.64,length(ray));
      vec2 uv=v;
      float band=1.-smoothstep(.01,.12,abs(ray.y));
      uv.x+=heat*band*.00095*sin(uv.y*175.+time*4.+sin(uv.x*40.+time*2.));
      vec2 trail=ray*(edge*push*.011);
      vec3 color=texture2D(frame,uv).rgb*.4;
      color+=texture2D(frame,uv-trail).rgb*.3;
      color+=texture2D(frame,uv-2.*trail).rgb*.2;
      color+=texture2D(frame,uv-3.*trail).rgb*.1;
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
   }))
   mesh.frustumCulled=false;screen.add(mesh)
   target=new T.WebGLRenderTarget(1,1,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,samples:2})
   uniforms.frame.value=target.texture
 }
 return (scene,camera,r,t,enabled,winter)=>{
   const push=Math.max(0,(r.v-15)/13)+r.near*1.8
   const heat=!winter&&r.region<4?.7:0
   if(!enabled||software||(!heat&&!push)){
     renderer.render(scene,camera)
     return {...renderer.info.render}
   }
   if(!target)setup()
   renderer.getDrawingBufferSize(size);target.setSize(size.x,size.y)
   uniforms.push.value=push;uniforms.heat.value=heat;uniforms.time.value=t
   renderer.setRenderTarget(target);renderer.render(scene,camera)
   const stats={...renderer.info.render}
   renderer.setRenderTarget(null);renderer.render(screen,lens)
   stats.calls++;stats.triangles++
   return stats
 }
}
