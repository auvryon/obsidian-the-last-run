// Time since input, in simulation seconds. The pose follows the physics clock,
// including the load and impact intervals, independently of render FPS.
export const loadTime=6/120, launch=10.4, gravity=24, flight=103/120
export const touch=loadTime+flight
const smooth=(a,b,t)=>{
 const x=Math.max(0,Math.min(1,(t-a)/(b-a)))
 return x*x*(3-2*x)
}
export function leap(age){
 const u=(age-loadTime)/flight
 const settle=age-touch
 const load=Math.sin(Math.PI*Math.min(1,Math.max(0,age/loadTime)))
 const weight=smooth(0,.13,age)*(1-smooth(.035,.225,settle))
 const launchUp=smooth(-.06,.13,u)*(1-smooth(.13,.51,u))
 const dive=smooth(.48,.84,u)*(1-smooth(.84,1.01,u))
 const impact=smooth(-.015,.064,settle)*(1-smooth(.064,.21,settle))
 const pelvis=smooth(.04,.114,settle)*(1-smooth(.114,.26,settle))
 const arc=smooth(.05,.39,u)*(1-smooth(.57,.96,u))
 const pitch=.33*launchUp-.29*dive
 return {u,load,weight,pitch,impact,pelvis,arc,launchUp,dive,
   stretch:.105*arc+.04*launchUp-.09*pelvis-.045*load,
   tail:(a)=>a*(.40*Math.sin(5.45*u-1.65*a-.61)*weight-.27*pelvis)}
}
// Local targets relative to the shoulder or hip. Forepaws unfold to catch
// the landing, hocks trail on takeoff and then swing under the pelvis.
export function pawTarget(p,fore,side){
 const u=p.u+(side>0?.019:-.019)
 if(fore){
   const reach=smooth(.11,.44,u),catchUp=smooth(.68,1.08,u)
   return {z:-.18-.64*reach+.85*catchUp+.047*side,
     y:.37+.24*reach-.55*smooth(.51,.985,u)+.065*side*p.dive,
     angle:-.86+1.22*reach-.4*catchUp}
 }
 const fold=smooth(.39,.78,u),land=smooth(.91,1.14,u)
 return {z:.57+.29*smooth(.06,.33,u)-.88*fold-.32*land-.06*side,
    y:.14+.39*smooth(.035,.35,u)-.14*fold-.33*land,
    angle:-1.05+.74*fold+.31*land}
}
