// Shared sampled motion for rendering, collision detection, cues and replay.
// Distances are metres; depth is the half-length along the running direction.
export const hints={
 avalanche:'SALTA LA AVALANCHA',bridge:'SALTA EL PUENTE',geyser:'SALTA EL GÉISER',
 dune:'SALTA LA DUNA',vortex:'EVITA EL TORBELLINO',quicksand:'SALTA LA ARENA MOVEDIZA',
 tree:'SALTA EL ÁRBOL',rubble:'SALTA LOS ESCOMBROS',column:'ESQUIVA LA COLUMNA',
 pendulum:'ESQUIVA EL PÉNDULO',swarm:'EVITA EL ENJAMBRE',snake:'SALTA LA SERPIENTE',
 stampede:'SALTA LA ESTAMPIDA',flood:'SALTA LA OLA',vine:'ESQUIVA LAS LIANAS',
 platform:'SALTA LA PLATAFORMA'
}
const biomes=[
 ['dune','geyser','quicksand','vortex','snake','roller','pit','avalanche'],
 ['avalanche','roller','bridge','pit','dune','geyser','rubble','snake'],
 ['column','pendulum','platform','bridge','rubble','spikes','pit','gate'],
 ['vortex','dune','geyser','quicksand','avalanche','roller','pit','rubble'],
 ['snake','stampede','swarm','tree','log','flood','quicksand','bridge'],
 ['vine','tree','stampede','swarm','flood','snake','log','bridge']
]
const sizes={
 // lateral radius, vertical clearance, longitudinal radius, impact
 rock:[1.45,1.12,1.25,'stone'],gate:[6,3.6,1.25,'stone'],wall:[3.45,4.2,1.25,'stone'],
 roller:[1.12,1.95,1.12,'stone'],spikes:[1.85,1.22,.69,'metal'],pit:[5.95,.08,1.25,'sand'],
 log:[3.5,.96,.59,'wood'],water:[1.35,.08,1.25,'water'],mud:[2.9,.08,1.25,'mud'],
 avalanche:[2.46,1.32,1.04,'stone'],bridge:[5.95,.1,1.24,'wood'],geyser:[1.48,1.39,.92,'sand'],
 dune:[3.14,1.06,1.17,'sand'],vortex:[1.32,1.34,.99,'sand'],quicksand:[3,.11,1.22,'sand'],
 tree:[3.15,1.05,.72,'wood'],rubble:[2.93,1.33,1.06,'stone'],column:[2.06,1.34,.78,'stone'],
 pendulum:[.94,1.39,.82,'stone'],swarm:[2.03,1.4,.87,'vegetation'],snake:[1.55,.41,.42,'vegetation'],
 stampede:[3.18,1.38,1.15,'vegetation'],flood:[5.88,1.01,1.23,'water'],vine:[1.63,1.39,.75,'vegetation'],
 platform:[2.27,1.1,1.08,'metal']
}
const patterns=[
 [['geyser','dune'],['vortex','quicksand']],
 [['avalanche','roller'],['bridge','pit']],
 [['column','pendulum'],['platform','rubble']],
 [['vortex','geyser'],['dune','avalanche']],
 [['stampede','log'],['snake','swarm']],
 [['vine','tree'],['stampede','flood']]
]
export function diversify(o,region,index,level){
 if((region===0&&index<4)||o.type==='water'||o.type==='wall')return
 const period=10-level, beat=index%period, sequence=Math.floor(index/period)
 if(beat<2&&index>=period)o.type=patterns[region][sequence%2][beat]
 else if(o.phase>1.18||index===0)o.type=biomes[region][(index+Math.floor(o.phase*13))%8]
 const w=sizes[o.type][0]
 o.x=o.w>=6?0:o.x*(6-w)/(6-o.w)
 o.w=w
 o.rate=.84+level*.13
}
const sat=v=>Math.min(1,Math.max(0,v))
export function hazard(o,time,playerDistance=o.d){
 const {type,phase=0}=o
 const spec=sizes[type], t=time*(o.rate||1)
 let x=o.x,w=o.w,height=spec[1],depth=spec[2],lift=0
 const progress=sat((48-(o.d-playerDistance))/33)
 const wave=Math.sin(1.36*t+phase),dir=phase<3?1:-1
 switch(type){
 case 'roller': x=4.5*Math.sin(time*1.6+phase);break
 case 'avalanche': x=3.39*dir*Math.sin(t*1.07+phase);break
 case 'geyser':height=.19+1.2*(.5+.5*Math.sin(t*3.8+phase))**2;break
 case 'vortex':x=4.35*wave;break
 case 'dune':x=dir*2.75*Math.sin(.91*t+phase);break
 case 'quicksand':w*=.89+.11*wave;break
 case 'tree':case 'rubble':lift=1-progress*progress;break
 case 'bridge':case 'pit':depth*=.09+.91*progress;break
 case 'column':x=3.73*wave;break
 case 'vine':case 'pendulum':
   x=(type==='vine'?4.1:4.85)*wave
   lift=.32*wave*wave
   height=1.07+lift
   break
 case 'platform':x=3.6*Math.sin(t*.94+phase);height=.69+.39*Math.sin(t*2+phase);break
 case 'swarm':x=3.75*Math.sin(t*.86+phase);break
 case 'stampede':case 'snake':x=(6-w)*Math.sin((type==='snake'?1.08:1.51)*t+phase);break
 case 'flood':height=.77+.24*wave;break
 case 'log':x=2.44*Math.sin(t*.84+phase);break
 }
 return {x,w,height,depth,material:spec[3],active:!o.done,lift,progress,t,dir}
}

// Match the three bodies to their individual lanes, instead of testing the
// empty space between members against the entire formation.
export function herdMember(group,o,i){
 const side=Math.cos(group.t*1.51+o.phase)>0?1:-1
 const run=group.t*16+i*4
 return {x:group.x+i*2.32,d:o.d+.74*Math.sin(i*2.3+o.phase),side,run}
}
