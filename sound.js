import {hazard} from './hazards.js'
// All times in seconds on the Web Audio clock.
const hz = m => 440*2**((m-69)/12)
const vary = () => .86 + Math.random()*.28
const clamp = v => Math.max(0,Math.min(v,1))
export class AudioEngine {
  constructor(){
    this.state='menu'
    this.region=this.speed=this.stride=this.breath=0
    this.hp=100
    this.effort=this.layer=0
    this.voices=new Set()
    this.set(.8,.62,.85,false,.6)
  }
  init(){
    if(this.c) return
    const c=this.c=new AudioContext()
    const compressor=c.createDynamicsCompressor()
    compressor.threshold.value=-13
    compressor.knee.value=9
    compressor.ratio.value=9
    compressor.attack.value=.003
    compressor.release.value=.25
    // Smooth ceiling catches coincident drum, guitar and impact transients.
    const limit=c.createWaveShaper()
    limit.curve=Float32Array.from({length:2049},(_,i)=>.94*Math.tanh((i/1024-1)*1.14))
    compressor.connect(limit).connect(c.destination)
    for(const bus of ['master','music','sfx','ambient']){
      const g=this[bus]=c.createGain()
      g.gain.value=0
      g.connect(bus==='master'?compressor:this.master)
    }
    // Shared soft saturation followed by a cabinet-style high roll-off.
    const amp=this.guitar=c.createWaveShaper(),cab=c.createBiquadFilter()
    amp.oversample="2x"
    amp.curve=Float32Array.from({length:1025},(_,i)=>.29*Math.tanh(12*(i/512-1)))
    cab.frequency.value=3250
    cab.Q.value=-3
    const tight=c.createBiquadFilter()
    tight.type='highpass'
    tight.frequency.value=88
    // Speaker cabinet resonances and a very short stereo room return.
    const body=c.createBiquadFilter(),bite=c.createBiquadFilter()
    body.type=bite.type='peaking'
    body.frequency.value=215;body.Q.value=1.2;body.gain.value=2.1
    bite.frequency.value=1740;bite.Q.value=.78;bite.gain.value=2.8
    amp.connect(tight).connect(body).connect(bite).connect(cab).connect(this.music)
    for(const side of [-1,1]){
      const echo=c.createDelay(.08),pan=c.createStereoPanner(),wet=c.createGain()
      echo.delayTime.value=side<0?.022:.039
      pan.pan.value=side*.85;wet.gain.value=.085
      cab.connect(echo).connect(pan).connect(wet).connect(this.music)
    }
    this.strings=[.155,.224,.32].map(position=>this.pluck(position))
    const b=this.noise=c.createBuffer(1,3*c.sampleRate,c.sampleRate)
    const d=b.getChannelData(0)
    for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1
    const wind=this.wind=c.createBufferSource()
    wind.buffer=b
    wind.loop=true
    const f=this.gust=c.createBiquadFilter()
    f.type='bandpass'
    const g=this.air=c.createGain()
    g.gain.value=0
    wind.connect(f).connect(g).connect(this.ambient)
    wind.start()
    this.mix()
  }
  // Plucked string with 256 samples per cycle, a pick-position notch and
  // progressive high-frequency damping. Playback rate sets the fret.
  pluck(position){
    const c=this.c,N=256,b=c.createBuffer(1,N*620,c.sampleRate),a=b.getChannelData(0)
    for(let j=0;j<N;j++){
      const u=j/N
      a[j]=2*Math.min(u/position,(1-u)/(1-position))-1+.16*(Math.random()-.5)
    }
    for(let i=N;i<a.length;i++){
      const k=i-N
      a[i]=.997*(a[k]*.52+.24*(a[k?k-1:N-1]+a[k+1]))
    }
    return b
  }
  string(t,m,length,gain,pan,kind=0,mute=false){
    if(this.voices.size>=75)return
    const c=this.c,source=c.createBufferSource(),env=c.createGain(),stereo=c.createStereoPanner()
    source.buffer=this.strings[kind]
    const rate=256*hz(m)/c.sampleRate
    source.playbackRate.setValueAtTime(rate*(mute?1.035:1.017),t)
    source.playbackRate.exponentialRampToValueAtTime(rate,t+.037)
    if(m>=59&&length>.28&&!mute){
      // A picked bend settles into vibrato, using the same string voice.
      const bend=m>=67?1.05946:1.018
      source.playbackRate.exponentialRampToValueAtTime(rate*bend,t+.108)
      for(let k=.15;k<length;k+=.043)
        source.playbackRate.linearRampToValueAtTime(rate*bend*(1+.009*Math.sin(k*34)),t+k)
    }
    env.gain.setValueAtTime(0,t)
    env.gain.linearRampToValueAtTime(gain,t+.003)
    env.gain.exponentialRampToValueAtTime(gain*(mute?.08:.64),t+length*.81)
    env.gain.exponentialRampToValueAtTime(.0001,t+length)
    stereo.pan.value=pan
    source.connect(env).connect(stereo).connect(kind===2?this.music:this.guitar)
    this.voices.add(source)
    source.onended=()=>{
      this.voices.delete(source)
      source.disconnect();env.disconnect();stereo.disconnect()
    }
    source.start(t)
    source.stop(t+length+.005)
  }
  resume(){return this.c?.resume().catch(()=>{})}
  suspend(){return this.c?.suspend().catch(()=>{})}
  start(){
    if(!window.AudioContext) return
    this.init()
    this.resume()
    this.startMusic()
  }
  set(master,music,effects,mute,ambient=effects){
    this.levels=[master,music,effects,ambient].map(clamp)
    this.muted=mute
    this.mix()
  }
  setMasterVolume(v){this.levels[0]=clamp(v);this.mix()}
  setMusicVolume(v){this.levels[1]=clamp(v);this.mix()}
  setSfxVolume(v){this.levels[2]=clamp(v);this.mix()}
  setAmbientVolume(v){this.levels[3]=clamp(v);this.mix()}
  setMuted(v){this.muted=v;this.mix()}
  mix(){
    if(!this.c)return
    const [a,b,c,d]=this.levels,p=this.state==='pause'
    const levels={master:this.muted?0:a,music:this.timer&&!p?b*1.23:0,sfx:c,ambient:p?0:d}
    for(const bus in levels)this[bus].gain.setTargetAtTime(levels[bus],this.c.currentTime,.025)
  }
  // One enveloped voice. Noise uses filter center frequencies in place of pitch.
  voice(bus,t,wave,f,end,vol,len,attack=.006,pan=0,cut=0,mod=false){
    const c=this.c
    if(!c||this.voices.size>90)return
    const noise=wave.endsWith('pass')
    const src=noise?c.createBufferSource():c.createOscillator()
    const g=c.createGain(),p=c.createStereoPanner()
    const nodes=[src,g,p]
    const stop=t+len
    let pitch=src.frequency,out=src
    if(noise||cut){
      const filter=c.createBiquadFilter()
      filter.type=noise?wave:'lowpass'
      filter.frequency.value=cut||f
      filter.Q.value=noise?1.5:.6
      src.connect(filter)
      out=filter
      nodes.push(filter)
      if(noise){
        src.buffer=this.noise
        pitch=filter.frequency
      }
    }
    if(!noise)src.type=wave
    pitch.setValueAtTime(f,t)
    pitch.exponentialRampToValueAtTime(end,stop)
    p.pan.value=pan
    out.connect(g).connect(p).connect(this[bus])
    g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime(vol,t+attack)
    g.gain.exponentialRampToValueAtTime(.0001,stop)
    g.gain.setValueAtTime(0,stop+.001)
    if(mod){
      for(const [target,rate,depth] of [[pitch,22,f*.19],[g.gain,29,.37*vol]]){
        const lfo=c.createOscillator(),amount=c.createGain()
        lfo.frequency.value=rate
        amount.gain.setValueAtTime(depth,t+attack)
        amount.gain.exponentialRampToValueAtTime(.00001,stop)
        lfo.connect(amount).connect(target)
        lfo.start(t+attack)
        lfo.stop(stop)
        nodes.push(lfo,amount)
      }
    }
    this.voices.add(src)
    src.onended=()=>{
      this.voices.delete(src)
      for(const node of nodes)node.disconnect()
    }
    if(noise)src.start(t,Math.random()*.5)
    else src.start(t)
    src.stop(stop+.002)
  }
  playSfx(name,{pan=0,volume=1,index=0,material,speed=this.speed,normal}={}){
    if(!this.c||this.muted)return
    const t=this.c.currentTime
    const v=(w,f,e,a,l,d=0,k=.004,cut=0,mod=false)=>this.voice('sfx',t+d,w,f,e,a*volume,l,k,pan,cut,mod)
    const hiss=(...args)=>v('bandpass',...args)
    const boom=(a,l=.4,d=0)=>v('sine',155*vary(),39,a,l,d)
    switch(name){
      case 'step':{
        const [freq,body,decay,grit]={
          snow:[3270,115,.178,.51],sand:[1780,137,.235,.32],stone:[870,192,.135,.25],earth:[740,141,.182,.3],
          mud:[540,101,.269,.47],vegetation:[2920,129,.245,.32],water:[3130,124,.26,.31]
        }[this.surface]||[1730,126,.215,.28]
        const f=freq*vary(),length=decay*vary(),power=clamp(this.speed/25)
        v('sine',body*vary()*(index<2?1:.86),51,.105+power*.18,length)
        hiss(f,f*.43,grit,length)
        hiss(4100*vary(),f,.12,length*.47,.013*vary())
        if(this.surface==='mud'||this.surface==='water')hiss(437,1460,.29,.14,.038)
        if(this.surface==='stone')v('triangle',310*vary(),170,.069,.078)
        if(this.surface==='vegetation')v('highpass',2600,5400,.052,.26,.02)
        break
      }
      case 'jump': boom(.18);hiss(480,2400,.4,.47,0,.065);break
      case 'land':boom(.32);hiss(1600,270,.44,.56);break
      case 'hit':{
        const impact=.31+.69*clamp(speed/27)
        volume*=impact
        pan=Math.tanh((Number(normal?.x??normal)||0)*.61)
        const [f,tone,decay]=({metal:[3700,573,.57],wood:[1130,187,.32],stone:[2120,91,.64],
          sand:[1650,74,.8],vegetation:[3430,143,.46],mud:[420,105,.62],water:[3120,106,.84]})[material]||[1740,121,.54]
        boom(.51,decay)
        hiss(f,270,.66,decay)
        v('triangle',tone,tone*.68,.24,decay)
        if(material==='metal')v('square',910,840,.079,.46,0,.003,1800)
        if(speed>9)this.playSfx('growl',{volume:impact*.78})
        break
      }
      case 'dodge': hiss(2400,250,.42,.45,0,.08);break
      case 'slide': v('highpass',750,5000,.08,.86);hiss(670,280,.38,.9);break
      case 'claw': for(let i=0;i<3;i++)hiss(5600,340,.42,.23,i*.043);break
      case 'growl':
        v('sawtooth',78*vary(),42,.2,.69,0,.04,520,true)
        hiss(491,185,.39,.63,0,.092,0,true)
        break
      case 'roar':
        v('sawtooth',101,43,.22,1.6,0,.17,700,true)
        v('triangle',58,32,.24,1.5,0,.11,0,true)
        hiss(770,195,.36,1.43,0,.22,0,true)
        break
      case 'pant':hiss(1170*vary(),510,.224,.39,0,.07);hiss(620,1300,.124,.21,.235,.06);break
      case 'breath':hiss(510*vary(),960,.115,.68,0,.18);hiss(810,420,.148,.59,.41,.11);break
      case 'water':hiss(3600,790,.32,.85);for(let i=0;i<8;i++)v('sine',450*vary(),930*vary(),.048,.13,i*.048);break
      case 'roll':case 'collapse':case 'break':
        for(let i=0;i<8;i++){
          const d=i*(name==='break'?.023:.11)*vary()
          boom(.15,.27,d)
          hiss(900*vary(),270,.18,.34,d)
        }
        if(name==='collapse'){boom(.46,1.8);v('lowpass',550,110,.71,2)}
        break
      case 'shot':boom(.38);v('highpass',1300,5000,.21,.23);break
      case 'coin':case 'bonus':case 'checkpoint':
        ;[74,81,86].forEach((m,i)=>v('sine',hz(m),hz(m),.105,.88,.105*i))
        break
      case 'nav':case 'click':hiss(1370,630,.23,.1);boom(.067,.087);break
      case 'confirm':boom(.19,.29);hiss(2900,680,.3,.22);hiss(830,430,.22,.21,.076);break
      case 'dead':boom(.34,1.8);v('triangle',146,38,.26,2.4);break
      case 'win':[50,57,62,66,69,74].forEach((m,i)=>v('triangle',hz(m),hz(m),.145,2.4,i*.17,.07));break
    }
  }
  fx(name,details){this.playSfx(name,details||{})}
  motion(r,o,distance,winter){
    this.mode=r.mode
    this.effort=1-clamp((r.energy??100)/100)
    this.surface=winter?'snow':['sand','stone','earth','sand','mud','vegetation'][r.region]
    if(!this.c||this.muted)return
    const now=this.c.currentTime
    if(r.v>0&&['brake','skid'].includes(r.mode)&&!(now<this.scrape)){
      const v=clamp(r.v/21)*(r.mode==='skid'?1:.47)
      this.scrape=now+.116
      this.voice('sfx',now,'bandpass',2100*vary(),390,.48*v,.32,.014,Math.tanh(r.vx*.15))
      for(let i=0;i<3;i++)this.voice('sfx',now+.03*i,'highpass',3100*vary(),5700,.074*v,.16,.003,i*.66-.66)
    }
    if(!o||o.done||distance<0||distance>38||!r.v)return
    const h=hazard(o,r.time,r.d),dx=h.x-r.x
    if((!winter||h.material==="water")&&distance<1.4&&Math.abs(dx)<h.w&&['sand','water','mud','vegetation'].includes(h.material))this.surface=h.material
    if(this.last===o&&now<this.cue)return
    this.last=o
    // Each source has its own pulse interval, spectral sweep, body and decay.
    const profiles={
      roller:[.17,545,129,83,.43],rock:[.65,390,190,76,.28],avalanche:[.105,1390,250,105,.52],
      gate:[.54,950,220,127,.29],wall:[.79,483,160,91,.37],rubble:[.13,1790,470,119,.45],
      column:[.37,258,785,107,.72],pendulum:[.27,1100,271,167,.54],
      bridge:[.19,1170,337,182,.42],log:[.25,720,419,134,.32],tree:[.29,1400,305,221,.57],
      pit:[.27,1760,143,74,.48],geyser:[.28,660,4250,94,.93],dune:[.23,1305,746,0,.65],
      vortex:[.15,485,1580,0,.47],quicksand:[.37,505,230,156,.36],mud:[.5,590,261,193,.26],
      platform:[.34,2290,840,329,.39],spikes:[.43,3190,970,443,.26],
      swarm:[.16,380,510,212,.53],snake:[.24,5430,2840,0,.5],stampede:[.098,750,246,113,.36],
      vine:[.26,2180,880,0,.4],flood:[.19,3400,420,83,.77],water:[.36,2500,914,0,.43]
    }
    const [interval,f,end,body,len]=profiles[o.type]||profiles.rock
    this.cue=now+interval*vary()
    const pan=Math.tanh(dx/(2+distance*.14))
    const gain=.075+.34*clamp(1-Math.hypot(dx,distance)/38)
    const cue=(w,a,b,v,l,p=pan,cut=0)=>this.voice('sfx',now,w,a*vary(),b,gain*v,l,.009,p,cut)
    cue('bandpass',f,end,1,len)
    if(body)cue('triangle',body,body*.55,.52,len*.84)
    if(h.material==='metal')cue('square',body*3,body*2.76,.18,len,pan,1900)
    if(h.material==='wood')cue('bandpass',2600,450,.81,.135)
    if(o.type==='swarm')cue('sawtooth',196,233,.22,len,pan,1550)
    if(o.type==='stampede'||o.type==='avalanche')cue('lowpass',310,87,.96,.48,-pan)
    if(o.type==='vortex'||o.type==='vine')cue('highpass',2110,5300,.24,.44,-pan)
  }

  subdivision(){
    return 15/(this.state==='run'?[96,111,128,145,161][this.layer]+[0,3,1,5,-6,4][this.region]:this.state==='menu'?144:92)
  }
  startMusic(){
    if(this.timer||!this.c)return
    this.next=this.c.currentTime+.02
    this.beat=0
    this.timer=setInterval(()=>{
      const now=this.c.currentTime
      if(this.next<now)this.next=now+.01
      while(this.next<now+.125){
        if(this.state!=='pause')this.compose(this.next,this.beat++)
        this.next+=this.subdivision()
      }
    },25)
    this.mix()
  }
  stopMusic(){
    clearInterval(this.timer)
    this.timer=null
    this.mix()
  }
  // Fuga de obsidiana. Drop D rhythm guitars, bass and lead in E minor.
  compose(t,n){
    const playing=this.state==='run',menu=this.state==='menu'
    const bar=Math.floor(n/16),i=n%16,b=bar%4,tick=this.subdivision()
    const region=playing?this.region:0
    if(playing&&!(i%4)){
      this.layer=this.speed<.1?0:this.mode==='walk'?1:this.mode==='trot'?2:this.mode==='sprint'?4:
        this.speed<5?1:this.speed<11?2:this.speed>21?4:3
      this.urgent=this.danger||this.hp<30
    }
    const sprint=playing&&this.layer===4,storm=region===3,urgent=playing&&this.urgent
    if(!playing&&!menu){
      if(i===0){
        const bass=this.state==='win'?40:28
        if(this.state==='win'){
          this.voice('music',t,'highpass',3900,8100,.147,1.7,.012,.29)
          for(const [j,m] of [59,64,68,71,76].entries())this.string(t+j*tick*1.5,m,tick*7,.13,j*.18-.36,1)
        }
        for(const interval of [0,12,19,this.state==='win'?28:27])
          this.string(t+interval*.006,bass+interval,tick*14,.078,.16,interval===0?2:1)
      }
      return
    }
    // Four bars of the title riff, a reply, then a broad half-time refrain.
    const refrain=bar%16>=8&&!storm
    const riff=[
      [0,0,2,0,3,3,5,5,8,0,10,0,12,7,14,5],
      [0,0,2,0,3,3,5,5,8,10,11,7,14,3],
      [0,0,2,0,3,3,5,5,8,0,10,0,12,7,14,10],
      [0,12,3,10,6,7,8,5,10,3,12,2,15,-2]
    ][b]
    const base=[28,30,28,26,31,33][region]
    const chords=[8,3,10,0,8,3,5,7]
    const root=base+(refrain?chords[bar%8]:0)
    const fill=b===3&&i>=(bar%8===7?10:13)
    const accent=i===0||i===8||(!refrain&&i===5)
    const double=sprint||storm||urgent
    const hit=(wave,f,end,volume,len,pan=0,delay=0)=>this.voice('music',t+delay,wave,f,end,volume,len,.002,pan)
    if(playing&&this.layer>0&&urgent&&!(i%4))hit('lowpass',411,98,.61,.35)
    if(playing&&this.layer<3){
      if(!i||i===10){
        this.string(t,root+12,tick*5,.063,-.37)
        this.string(t+.017,root+19,tick*5,.041,.37,1)
      }
      if(this.layer>=1){
        if(i%4===2)hit('highpass',5100,9200,.054,.22,.18)
        if(i===0||i===8)hit('sine',136,47,.219,.39)
        if(i===4||i===12)hit('bandpass',1480,640,.25,.19)
      }
      if(this.layer===2)for(let j=0;j<riff.length;j+=2){
        if(i===riff[j])this.string(t,root+riff[j+1],tick*1.8,.244,0,2)
      }
      return
    }
    if(sprint&&[1,7,13].includes(i))this.string(t,root+12,tick*.81,.18,-.43,1,true)
    if(!fill&&([0,3,6,8,11,14].includes(i)||double&&[2,7,10].includes(i))){
      hit('sine',151,45,.56,.4)
      hit('triangle',122,53,.18,.15)
      hit('bandpass',4600,1350,.27,.056)
    }
    if(i===4||i===12||fill&&i===15){
      hit('triangle',226,142,.32,.28,-.04)
      hit('bandpass',3900,1450,.52,.39,-.08,.004)
      hit('highpass',1850,4500,.24,.29,.16,.009)
      if(fill)hit('bandpass',2320,1430,.23,.13,0,tick*.46)
    }
    if(fill&&i!==15){
      const f=225-(i-10)*25
      hit('sine',f,f*.64,.38,.46,(i-12)*.19)
      hit('bandpass',1680,750,.23,.125)
      hit('triangle',f,f*.69,.21,.25,.15,tick*.51)
    }
    if(!i&&(!b||refrain)){
      hit('highpass',4300,7800,.16,1.25,-.47)
      hit('bandpass',7000,4500,.11,1.78,.47)
    }else if(!fill&&(!(i%2)||double&&i%4===3)){
      const open=i===14||refrain&&i%4===2
      hit('highpass',6200,10300,i%4===2?.105:.061,open?.59:.144,.38)
    }
    const line=refrain?[0,0,4,0,6,0,8,0,11,0,14,0]:riff
    for(let j=0;j<line.length;j+=2){
      if(line[j]!==i)continue
      const m=root+line[j+1],short=!refrain&&line[j+1]===0&&!accent
      const length=tick*((line[j+2]??16)-i)*(short?.68:1.05)
      this.string(t,m,length,.26,0,2,short)
      if(accent)hit('sine',hz(m),hz(m),.16,.39)
      for(const side of [-1,1]){
        const pick=t+(side>0?.009:0),fret=m+12+side*.055
        const strength=short?.137:.205
        this.string(pick,fret,length,strength,side*.86,side>0?1:0,short)
        if(!short){
          this.string(pick+.004,fret+7,length,strength*.82,side*.86,side>0?1:0)
          if(accent||refrain)this.string(pick+.008,fret+12,length,.08,side*.86,side>0?1:0)
        }
      }
      hit('bandpass',3200,875,.074,.064,.18)
    }
    // Answer the low riff with a bent, sustained lead and a short echo.
    const melody=refrain?[[0,24,6,27,8,31,14,29],[0,27,8,24,12,22],
       [0,22,3,24,6,27,10,29],[0,31,8,34,12,31]][b]:
       [[0,19,5,24,8,22,12,19],[0,15,5,17,8,19,14,22],
        [0,24,5,27,8,26,12,24],[0,22,6,19,10,15]][b]
    if(!refrain&&bar%8>=4&&!double)return
    for(let j=0;j<melody.length;j+=2){
      if(i!==melody[j]||fill)continue
      const note=base+12+melody[j+1],len=tick*((melody[j+2]??16)-i)
      this.string(t+.012,note,len,.103,.13,1)
      const f=hz(note)
      this.string(t+.016,note-12,len*.92,.068,-.16,0)
      this.voice('music',t+tick*3,'triangle',f,f,.036,len*1.6,.018,-.42)
    }
  }
  updateGameplayState({dt,state,region,speed,hp,airborne,danger}){
    this.update(dt,state,region,speed,hp,airborne,danger)
  }
  update(dt,state,region,speed,hp,airborne,danger=false){
    const changed=state!==this.state
    Object.assign(this,{state,region:Math.min(5,Math.floor(region)),speed,hp,danger})
    if(!this.c)return
    if(changed){
      this.mix()
      if(state==='win'||state==='dead')this.fx(state)
      if(state==='run'){
        if(!this.paused){this.beat=0;this.next=this.c.currentTime+.015}
        this.breath=.83
        this.stride=0
      }
    }
    this.paused=state==='pause'
    const t=this.c.currentTime,run=state==='run',storm=run&&region===3
    this.gust.frequency.setTargetAtTime(320+110*Math.sin(t*.94)+(run?speed*28:0),t,.13)
    this.air.gain.setTargetAtTime(.032+(run?speed*.007:0)+(storm?.24:0),t,.22)
    if(!run)return
    this.breath-=dt
    if(this.breath<=0){
      const effort=clamp(speed/29+this.effort*.29+(hp<30?.32:0))
      const pant=this.mode==='sprint'||effort>.73
      this.fx(pant?'pant':'breath',{volume:.58+effort*.98})
      this.breath=(pant?.72-.24*effort:2.17-1.41*effort)*vary()
    }
  }
  paw(side,index=0){
    if(this.c&&this.state==='run'&&this.speed>.01)
      this.playSfx('step',{volume:(.32+this.speed*.028)*vary()*(index<2?1:.87),pan:side*.27,index})
  }
  dispose(){
    this.stopMusic()
    if(!this.c)return
    this.wind.stop()
    for(const src of this.voices)src.stop()
    this.voices.clear()
    this.c.close()
    this.c=this.strings=this.guitar=this.noise=this.wind=this.gust=this.air=this.master=this.music=this.sfx=this.ambient=null
  }
}
export {AudioEngine as Sound}
