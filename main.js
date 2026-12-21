import {speedPass} from './speed.js'
import {navigation} from './navigation.js'
import {hints as dynamicHints,hazard} from './hazards.js'
import {leap} from './leap.js'
import {wildlife} from './wildlife.js'
import {trail,burst} from './trail.js'
import * as T from 'three'
import {cat} from './cat.js'
import {world,ground} from './world.js'
import {obstacles} from './obstacles.js'
import {Sound} from './sound.js'
import {Race,step,length,regions,clamp,center} from './race.js'
const $=s=>document.querySelector(s), panel=$('#panel'),canvas=$('canvas'),sound=new Sound()
const nav=navigation(panel,sound)
let returnAction=null
const polarRegions=['Mar de nieve','Cañón glaciar','Ruinas de hielo','La ventisca','Valle de cristal','Santuario polar']
const regionName=()=> (prefs.scenery?polarRegions:regions)[r.region]
const prefs={scenery:0,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches,visualFX:true,level:1,quality:1,master:.7,music:.6,effects:.8,ambient:.6,sens:1,mute:false,auto:true,pause:true,seed:2718,best:0}
try{Object.assign(prefs,JSON.parse(localStorage.obsidian2||'{}'))}catch{}
function save(){try{localStorage.obsidian2=JSON.stringify(prefs)}catch{}}
const probe=document.createElement('canvas').getContext('webgl2')
const infoExt=probe?.getExtension('WEBGL_debug_renderer_info')
const software=!!infoExt&&/swiftshader|llvmpipe|softpipe/i.test(probe.getParameter(infoExt.UNMASKED_RENDERER_WEBGL))
probe?.getExtension('WEBGL_lose_context')?.loseContext()
if(software&&prefs.auto)prefs.quality=0
if(!canvas.getContext('webgl2',{antialias:!software,alpha:false})){panel.innerText='Necesitás WebGL 2. Activá la aceleración gráfica del navegador y volvé a abrir el juego.';throw Error('WebGL2')}
const renderer=new T.WebGLRenderer({canvas,antialias:!software}),scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.08,520)
const draw=speedPass(renderer,software)
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.shadowMap.type=T.PCFSoftShadowMap
const sun=new T.DirectionalLight(0xffdb9d,3.2),sky=new T.HemisphereLight(0xfff2e2,0xe39770,1.65),fill=new T.DirectionalLight(0xb3d7ff,1.2)
fill.position.set(-4,4,5)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-14,right:14,bottom:-14,top:14,near:.2,far:80})
sun.shadow.normalBias=.025
sun.shadow.bias=-.0003
scene.add(sun,sun.target,sky,fill)
const fauna=wildlife(scene),animal=cat(),environment=world(scene,12,software),hazards=obstacles(scene)
scene.add(animal)
const disk=document.createElement('canvas');disk.width=disk.height=128
const ctx=disk.getContext('2d'),grad=ctx.createRadialGradient(64,64,1,64,64,64)
grad.addColorStop(0,'#170d07ef');grad.addColorStop(1,'#170d0700');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
let shade=new T.Mesh(new T.PlaneGeometry(1.65,3.7),new T.MeshBasicMaterial({map:new T.CanvasTexture(disk),transparent:true,depthWrite:false}))
scene.add(shade)
const impact=burst(scene),footprints=trail(scene,shade.material.map,animal,sound)
let redraw=true,camY=0,camV=0,roll=0,scale=1,state='menu',r=new Race(1,1),keys={},debug=false,t=0,acc=0,last=0,end=0,notice='',until=0,lost=false,camX=0
function resize(){
 redraw=true
 let q=prefs.quality,n=[512,1024,1536,2048][q]
 if(sun.shadow.mapSize.x!==n){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(n,n)}
 renderer.shadowMap.enabled=q>0
 renderer.setPixelRatio(Math.min(devicePixelRatio,[.72,1,1.4,2][q],software&&q===0?640/innerWidth:2)*scale)
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight
 camera.updateProjectionMatrix()
}
onresize=resize;resize()
function mix(){
 sound.set(prefs.master,prefs.music,prefs.effects,prefs.mute,prefs.ambient)
 $('#mute').innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 9H7L12 5V19L7 15H3Z '+(prefs.mute?'M16 9L22 15M16 15L22 9':'M15 8Q19 12 15 16M18 5Q25 12 18 19')+'"/></svg>'
}
function mute(){prefs.mute=!prefs.mute;mix();save()}
$('#mute').onclick=mute
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
addEventListener('pointerdown',()=>{sound.start();mix()},{once:true})
mix()
const logo='<svg width="84" height="66" viewBox="0 0 100 78" fill="none" stroke="#f7ce89" stroke-width="2"><path d="M50 3L70 20L91 10L83 38L69 59L50 74L31 59L17 38L9 10L30 20Z M30 20L50 36L70 20M18 34L38 44L43 58L50 63L57 58L62 44L82 34M50 63V74"/><path fill="#f7ce89" d="M29 34L42 39L40 42Z M71 34L58 39L60 42Z M45 56H55L50 60Z"/></svg>'
const btn=(action,label,main=false)=>'<button data-action="'+action+'" class="'+(main?'primary':'')+'">'+label+'</button>'
function show(next){
 state=next;keys={};acc=0
 let home=next==='menu',play=next==='run'
 document.body.className=play?'':'home'
 panel.hidden=play;panel.scrollTop=0;$('#hud').hidden=$('#touch').hidden=!play
 $('#bottom').hidden=play;$('#note').innerHTML=''
 if(play){nav.reset();return}
 if(home){if(scale!==1){scale=1;resize()}animal.hurt=0;r=new Race(prefs.seed,prefs.level);camX=0;until=0;panel.innerHTML=logo+'<h1>OBSIDIAN</h1><div class="subtitle">THE LAST RUN</div>'+btn('new','▶　Jugar',true)+(prefs.cp?btn('continue','Continuar · '+(prefs.cp.region+1)+'/6'):'')+(prefs.won?btn('endless','Sin fin'):'')+btn('options','Configuración')+btn('controls','Controles')+btn('credits','Créditos');nav.reset();return}
 let result=next==='win'||next==='dead',win=next==='win'
 let title=result?(win?'El santuario':'Fin del viaje'):'Pausa'
 if(result){
 end=t
 if(win){prefs.won=true;delete prefs.cp}
 prefs.best=Math.max(prefs.best,Math.floor(r.score));save()
 }
 panel.innerHTML='<small>'+regionName()+'</small><h2>'+title+'</h2>'+ (result?
 '<p>Distancia y tiempo <b>'+Math.floor(r.d)+' m · '+Math.floor(r.time/60)+' min '+Math.floor(r.time%60)+' s</b></p><p>Superados / daño <b>'+r.passed+' / '+r.damage+'</b></p><p>Velocidad máxima <b>'+Math.round(r.max*3.6)+' km/h</b></p><p>Puntos · rango '+(win?r.damage<25?'S':r.damage<90?'A':'B':'—')+' <b>'+Math.floor(r.score)+'</b></p><p>Récord <b>'+prefs.best+'</b></p><br>'+(!win&&prefs.cp&&!r.endless?btn('continue','Desde el refugio',true):'')+btn('retry','Reintentar',win||!prefs.cp):btn('resume','Reanudar',true)+btn('options','Configuración')+btn('controls','Controles')+btn('retry','Reiniciar'))+btn('menu','Menú principal')
 nav.reset()
}
function page(name){
 returnAction=name;panel.scrollTop=0
 const field=(key,label,items)=>'<label>'+label+(items?'<select id="'+key+'">'+items.map((x,i)=>'<option value="'+i+'" '+(prefs[key]===i?'selected':'')+'>'+x+'</option>').join('')+'</select>':'<input id="'+key+'" '+(typeof prefs[key]==='boolean'?'type="checkbox" '+(prefs[key]?'checked':''):key==='seed'?'type="number" min="1" max="999999" value="'+prefs.seed+'"':'type="range" min="'+(key==='sens'?.5:0)+'" max="'+(key==='sens'?1.6:1)+'" step=".05" value="'+prefs[key]+'"')+'>')+'</label>'
 panel.innerHTML=name==='options'?'<h2>Configuración</h2>'+(state==='menu'?field('level','Dificultad',['Explorer','Survivor','Predator'])+field('seed','Semilla'):'')+field('scenery','Escenario',['Desierto','Aurora boreal'])+field('quality','Gráficos',['Low','Medium','High','Ultra'])+field('auto','Resolución auto')+field('reduced','Reducir cámara')+field('visualFX','Efectos intensos')+field('pause','Pausa automática')+field('sens','Sensibilidad')+field('master','Volumen')+field('music','Música · Rock')+field('effects','Efectos')+field('ambient','Ambiente'):
 name==='controls'?'<h2>Controles</h2>'+['A D / ← →|Moverse','W S / ↑ ↓|Acelerar / parar','1 · 2 · 3|Caminar · trotar · galopar','S + A o D|Derrapar','Espacio|Saltar','Shift|Sprint','C / Ctrl|Deslizarse','Q / E|Esquivar','F|Romper espinas','Esc / R|Pausa / reiniciar en pausa','M|Silenciar','Agua turquesa|Recuperar vida'].map(x=>'<p><b>'+x.replace('|','</b>')+'</p>').join(''):logo+'<h2>Obsidian</h2><p>Modelado y animación procedurales · Texturas de pelaje y arenisca creadas con Tunee · Música original · Fuga de obsidiana · Rock instrumental.</p><p>Motor gráfico · Three.js r170 · Licencia MIT</p>'
 panel.innerHTML+='<br>'+btn('back','Volver',true)
 nav.reset()
}
function back(){show(state);nav.reset(returnAction);returnAction=null}
panel.oninput=e=>{
 let a=e.target,k=a.id
 prefs[k]=a.type==='checkbox'?a.checked:k==='seed'?clamp(Math.floor(+a.value),1,999999):+a.value
 redraw=true
 if(k==='scenery')until=0
 if(k==='quality'||k==='auto'){scale=1;resize()}
 mix();save()
}
function start(cp,endless=false,retry=false){
 if(!cp&&!endless){delete prefs.cp;save()}
 r=new Race(cp?.seed??(retry?r.seed:prefs.seed),cp?.level??(retry?r.level:prefs.level),cp,endless)
 camY=ground(0,r.d)+2.48;camV=roll=camX=0;animal.hurt=0;prevD=r.d;prevX=prevY=0;show('run');tell(regionName(),2.2);sound.fx('roar')
}
panel.onclick=e=>{
 let a=e.target.dataset.action;if(!a)return
 sound.fx('confirm')
 if(a==='new'||a==='endless')start(undefined,a==='endless')
 else if(a==='continue')start(prefs.cp)
 else if(a==='retry')start(undefined,r.endless,true)
 else if(a==='resume')show('run')
 else if(a==='menu')show('menu')
 else if(a==='back')back()
 else page(a)
}
const gaitLabels={walk:'Caminata',trot:'Trote',gallop:'Galope',sprint:'Sprint',idle:'Reposo',brake:'Frenada',skid:'Derrape',jump:'Salto',land:'Apoyo',hurt:'Impacto'}
const codes={Digit1:'walk',Digit2:'trot',Digit3:'gallop',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'up',ArrowUp:'up',KeyS:'slow',ArrowDown:'slow',ShiftLeft:'fast',ShiftRight:'fast',KeyC:'down',ControlLeft:'down',ControlRight:'down',Space:'jump',KeyF:'attack',KeyQ:'dash',KeyE:'dash'}
onkeydown=e=>{
 if(e.altKey||e.metaKey)return
 if(!sound.c){sound.start();mix()}
 if(state!=='run'&&nav.handle(e))return
 if(e.code==='Escape'){
   e.preventDefault()
   if(e.repeat)return
   if(state!=='run'&&panel.querySelector('[data-action=back]'))back()
   else if(state==='run'||state==='pause')show(state==='run'?'pause':'run')
   else if(state!=='menu')show('menu')
   return
 }
 if(e.target.matches('input,select')||e.repeat)return
 if(e.code==='KeyM')mute()
 if(e.code==='Backquote'){debug=!debug;redraw=true}
 if(e.code==='KeyR'&&['pause','win','dead'].includes(state))start(undefined,r.endless,true)
 if(state==='run'&&codes[e.code]){
   e.preventDefault()
   const action=codes[e.code]
   if(action==='walk'||action==='trot'||action==='gallop'||action==='up'||action==='fast'){
     r.cruise=action==='walk'?2.6:action==='trot'?6.3:16+r.level
   }
   keys[action]=e.code==='KeyQ'?-1:1
 }
}
onkeyup=e=>{let k=codes[e.code];if(!['jump','attack','dash'].includes(k))keys[k]=false}
onblur=()=>{keys={};if(prefs.pause&&state==='run')show('pause')}
document.onvisibilitychange=()=>{if(document.hidden)onblur()}
for(let [k,v] of Object.entries({left:'←',right:'→',slow:'S',fast:'Sprint',down:'C',attack:'F',jump:'↑',pause:'Ⅱ'})){
 let b=document.createElement('button');b.innerText=v;$('#touch').append(b)
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);if(k==='pause')show('pause');else keys[k]=true}
 b.onlostpointercapture=()=>{if(!['jump','attack'].includes(k))keys[k]=false}
}
canvas.onwebglcontextlost=e=>{e.preventDefault();lost=true;if(state==='run')show('pause');panel.innerText='Se perdió el contexto gráfico. Restaurando…'}
canvas.onwebglcontextrestored=()=>{lost=false;show('menu')}
function tell(msg,sec=1){notice=msg;until=t+sec}
function event(e){
 if(e==='land')footprints.land(r)
 if(['win','hit','break','water'].includes(e))impact(r,t,e)
 if(['win','dead'].includes(e)){show(e);return}
 sound.fx(e,e==='hit'?r.contact:undefined)
 if(e==='checkpoint'){if(!r.endless){prefs.cp=r.snapshot();save()}tell(regionName()+' · '+(r.endless?'Sin fin':'Progreso guardado'),2.5)}
 if(e==='hit'){animal.hurt=1;tell('Impacto',.65)}
 if(e==='bonus')tell('Esquiva perfecta  +125')
 if(e==='water')tell('Recuperación')
 if(e==='break')tell('Garras  +100')
}
show('menu')
let count=0,total=0,prevX=0,prevY=0,prevD=0
const hints={...dynamicHints,rock:'Espacio · Saltar',spikes:'F · Garras',gate:'C · Deslizar',pit:'Espacio · Saltar',wall:'A / D · Rodear',roller:'Q / E · Esquivar',mud:'Evitar el barro',log:'Espacio · Saltar',water:'Agua · Recuperar'}
const iceHints={...hints,rock:'Saltá el hielo',pit:'Saltá la grieta',gate:'C · Bajo los carámbanos',spikes:'F · Rompé el hielo',dune:'Saltá el ventisquero',quicksand:'Saltá la nieve profunda',swarm:'Evitá el granizo',snake:'Saltá la cresta de hielo',vine:'Esquivá el hielo',mud:'Evitá el aguanieve'}
function frame(now){
 requestAnimationFrame(frame)
 if(lost||document.hidden)return
 let elapsed=now-last,dt=Math.min(.15,elapsed/1000);last=now
 if(state==='pause'&&sound.state==='pause'&&canvas.width>0&&!redraw)return
 redraw=false
 if(state!=='pause')t+=dt
 if(state==='run'){
 acc+=dt
 while(acc>=step&&state==='run'){prevX=r.x;prevY=r.y;prevD=r.d;acc-=step;r.tick(keys,event,prefs.sens)}
 }
 let run=state==='run',home=state==='menu',win=state==='win',blend=run&&Math.abs(prevD-r.d)<1?1-acc/step:0
 total+=dt
 if(++count>=24){
 if(prefs.auto&&run){let next=clamp(scale+(total>.58?-.15:total<.436?.05:0),.55,1);if(next!==scale){scale=next;resize()}}
 count=total=0
 }
 let x=r.x+(prevX-r.x)*blend,y=r.y+(prevY-r.y)*blend,d=r.d+(prevD-r.d)*blend
 let reg=Math.min(5,r.region+clamp((d-(r.lap*6+r.region)*2000-1750)/250,0,1))
 let g=ground(x,d),pitch=Math.atan((ground(x,d+1)-ground(x,d-1))/2)
 const pose=animal.pose=leap(Math.max(0,r.jumpAge-blend*step))
 animal.position.set(x,g+y-.006,-d)
 let bank=Math.atan((ground(x+.5,d)-ground(x-.5,d)))
 animal.rotation.set(pitch*(1-pose.weight)+pose.pitch,home?2.59+.05*Math.sin(t*.42):-.033*r.vx,bank,'ZXY')
 animal.chase(!home&&!win&&(prefs.reduced||r.time>1.1))
 animal.updateMatrix()
 animal.roar=run?Math.max(0,1-r.time/1.25):0
 animal.mode=r.mode;animal.acceleration=r.acceleration;animal.speed=r.v;animal.reduced=prefs.reduced||!prefs.visualFX
 animal.tired=r.exhaust;animal.dead=state==='dead';animal.win=win
 if(state!=='pause')animal.update(dt,home||win||animal.dead?0:r.v,y,r.slide,r.attack>0,t,r.vx/15)
 shade.position.set(x,g+.018,-d);shade.rotation.set(pitch-Math.PI/2,animal.rotation.y,bank,'ZXY');shade.material.opacity=1-y*.29
 sun.position.set(x+16,g+18, -d-26);sun.target.position.set(x,g,-d-6)
 const winter=prefs.scenery===1
 sun.color.set(winter?0xcfeaff:0xffdb9d)
 sky.color.set(winter?0xabcaff:0xfff2e2)
 sky.groundColor.set(winter?0x829ee5:0xe39770)
 fill.color.set(winter?0x81fff2:0xb3d7ff)
 sun.intensity=winter?2.7:3.5-2.6*Math.max(0,1-Math.abs(reg-3))
 if(home||win){
 let u=win?Math.min(1,(t-end)/4):1,angle=win?u*2.65:0
 let radius=home?3.63+.09*Math.sin(t*.35):5-u*1.4
 camera.position.set(x+Math.sin(angle)*radius,g+1.17+.045*Math.sin(t*.6),-d+Math.cos(angle)*radius)
 camera.lookAt(x,g+(winter&&home?.90:.79),-d)
 camera.fov=innerWidth<innerHeight?58:winter&&home?42:38
 camera.setViewOffset(innerWidth,innerHeight,innerWidth<innerHeight?0:-innerWidth*.24,innerWidth<innerHeight?innerHeight*.22:0,innerWidth,innerHeight)
 }else{
 camera.clearViewOffset()
 const motion=prefs.reduced?0:1
 const chase=1-Math.exp(-dt*8)
 camX+=(x-camX)*chase
 roll+=(-r.vx*.005*motion-roll)*chase
 const goal=g+2.33+y*.42-.12*pose.impact-.24*(r.slide?1:0)
 if(Math.abs(camY-goal)>2){camY=goal;camV=0}
 const offset=camY-goal, impulse=camV+12*offset, decay=Math.exp(-12*dt)
 camY=goal+(offset+dt*impulse)*decay
 camV=(camV-dt*impulse*12)*decay
 const intro=motion*(1-T.MathUtils.smoothstep(r.time,0,1.68))
 let shake=motion*(Math.max(0,r.hit-1)*.18+.016*r.v/27*(1-pose.weight)*(r.region===1?1.5:1))
 camera.position.set(camX+intro*2.8+motion*((1-intro)*pose.arc*1.14+r.near*.44*Math.sign(r.vx)),camY+shake*Math.sin(t*95)-intro*1.29,-d+5.36-intro*4.74+motion*(1-intro)*.42*pose.impact+.42*pose.arc)
 camera.lookAt(camX*.45+x*.55+r.vx*.022-motion*pose.arc*.81,T.MathUtils.lerp(ground(camX,d+8)+.84+y*.39,g+.78+y*.78,intro),-d-6*(1-intro))
 camera.fov=prefs.reduced?62:54+r.v*.55+r.near*6-intro*12;camera.rotateZ(roll)
 }
 camera.updateProjectionMatrix()
 fauna(d,t,reg,winter);environment(d,t,reg,camera,animal,home?12:r.seed,prefs.quality,prefs.visualFX&&!prefs.reduced,winter);hazards(home||win?null:r,debug,winter)
 let o=r.list[r.index],distance=o?.d-r.d,shape=o&&hazard(o,r.time,r.d)
 const danger=distance>0&&distance<Math.max(16,r.v*(2.3-r.level*.3))&&shape.active&&
   (Math.abs(shape.x-r.x)<shape.w+1.5||Math.abs(hazard(o,r.time+distance/Math.max(1,r.v),o.d).x-r.x)<shape.w+.6)
 if(run)sound.motion(r,o,distance,winter)
 sound.update(dt,state,r.region,r.v,r.hp,y>0,danger)
 $('#flash').style.opacity=run&&prefs.visualFX?Math.max(0,r.hit-.65):0
 if(run){
 $('#region').textContent='0'+(r.region+1)+'　·　'+regionName()
 $('#meters').textContent=r.endless?Math.floor(d)+' m':Math.ceil(length-d)+' m al santuario'
 $('#progress').style.width=d%length/120+'%'
 if($('#gait').textContent!==gaitLabels[r.mode])$('#gait').textContent=gaitLabels[r.mode]
 if($('#speed').textContent!==Math.round(r.v*3.6)+' km/h')$('#speed').innerHTML='<strong>'+Math.round(r.v*3.6)+'</strong> km/h'
 $('#hp').style.width=r.hp+'%';$('#life').textContent=r.hp
 $('#energy').style.width=r.energy+'%'
 let msg=t<until?notice:danger?(winter?iceHints:hints)[o.type]+'　'+Math.ceil(distance)+' m':''
 if(!r.v)msg='W · Volver a correr'
 if(danger&&o.type==='gate'&&distance/r.v<.65)msg='Mantené C'
 if(r.v&&danger&&o.type==='wall')msg=o.x>0?'←  Cruzá a la izquierda':'Cruzá a la derecha  →'
 if(danger&&(dynamicHints[o.type]||['rock','pit','log'].includes(o.type))&&distance/r.v<.61)msg='¡Saltá ahora!'
 if(danger&&r.v>0&&r.v<4&&shape.w>5&&o.type!=='gate')msg='W · Acelerá antes de saltar'
 if($('#note').textContent!==msg)$('#note').innerHTML=msg?'<span>'+msg+'</span>':''
 }
 footprints(r,run,winter);impact(r,prefs.visualFX?t:t+2)
 const info=draw(scene,camera,r,t,run&&prefs.visualFX&&!prefs.reduced&&prefs.quality>0,winter)
 $('pre').hidden=!debug
 if(debug)$('pre').innerText=[r.mode,Math.round(1000/elapsed)+' FPS',info.calls+' llamadas',info.triangles+' triángulos','v '+r.v.toFixed(2)+' vx '+r.vx.toFixed(2)+' vy '+r.vy.toFixed(2),'normal lateral '+(r.normal||0),'escala '+scale.toFixed(2)].join('\n')

}
requestAnimationFrame(frame)
