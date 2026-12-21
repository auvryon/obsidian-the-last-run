// Each curtain folds in azimuth. Tilting the sampling direction with elevation
// makes the fine filaments converge towards the magnetic zenith.
export const polarSky=`
vec3 curtain(float x,float y,float time,float layer){
  float a=x+(y-.14)*(.25*x-.13)+.23*layer;
  float bend=sin(a*5.+time+layer*1.3);
  float u=a+.075*bend+.028*sin(17.*a-1.2*time+2.*layer);
  float ripple=n(vec2(34.*u,time*.58));
  float base=.145+.069*bend+.024*sin(u*19.+time)+.024*(ripple-.5)+layer*.067;
  float z=y-base;
  float glow=exp(-abs(z)*32.);
  float streaks=.29+.83*n(vec2(u*124.,time*.67))+.36*n(vec2(u*365.,time))+.21*ripple;
  float rays=smoothstep(-.008,.013,z)*exp(-max(z,0.)*(12.+7.*ripple))*streaks;
  float tint=smoothstep(.03,.19,z+.048*sin(a*9.+time)+layer*.061);
  vec3 lower=mix(vec3(.002,1.45,.48),vec3(.005,.66,.87),.5+.46*sin(6.*a-time));
  vec3 upper=mix(vec3(.11,.055,.71),vec3(.58,.035,.39),.5+.5*bend);
  return (mix(lower,upper,tint)*rays+.19*glow*lower)*(.55+.62*ripple);
}
vec3 polar(vec3 r){
  float x=atan(r.x,-r.z),y=r.y,t=clockS*.12;
  vec3 c=mix(vec3(.064,.126,.27),vec3(.003,.006,.036),smoothstep(-.015,.195,y));
  vec2 p=vec2(x,y)*106.;
  float star=h(floor(p));
  c+=smoothstep(.955,1.,star)*(1.-smoothstep(.0,.205,length(fract(p)-.5)))*(.78+.22*sin(t*12.+star*831.));
  c+=curtain(x,y,t,0.)+.69*curtain(x,y,-.63*t+1.6,1.);
  vec3 delta=r-normalize(vec3(.183,.176,-1.));
  float moon=length(delta);
  float maria=fb(delta.xy*101.);
  c+=vec3(.55,.79,1.)*(.45*exp(-moon*23.)+(.78+maria)*(1.-smoothstep(.022,.024,moon)));
  for(int k=0;k<3;k++){
    float i=float(k),a=x*7.+i*27.+pathD*.00024;
    float peak=.038+.1*n(vec2(a,1.))+.031*n(vec2(a*4.,1.))+.012*n(vec2(a*17.,2.))-.038*i;
    float fold=n(vec2(a*11.+y*57.,2.))+.5*n(vec2(a*38.+y*114.,4.));
    float snow=smoothstep(.0,.014,y-peak*.62+.048*(fold-.83));
    vec3 m=mix(vec3(.035,.062,.143),vec3(.28,.49,.68),snow*(.38+.6*n(vec2(a*15.+y*38.,1.))))*(1.-.34*i);
    m+=vec3(.034,.079,.12)*exp(-abs(y)*29.);
    c=mix(c,m,1.-smoothstep(peak-.002,peak,y));
  }
  return c;
}`
