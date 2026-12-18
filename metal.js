// Swept trefoil, with a rotating, gently fluted cross section.
function sculpture(){
 const {PI,sin,cos,sqrt,pow,abs,max,min}=Math,tau=PI*2
 const unit=a=>{let l=Math.hypot(...a)||1;return a.map(v=>v/l)},cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x],sub=(a,b)=>a.map((x,i)=>x-b[i])
 const center=t=>[.57*(sin(t)+2*sin(2*t)),.57*(cos(t)-2*cos(2*t)),-.62*sin(3*t)]
 function surface(t,v){
  let c=center(t),tangent=unit(sub(center(t+.001),center(t-.001))),a=unit(cross(tangent,[0,0,1])),b=cross(tangent,a)
  let r=.403+.046*cos(3*t+.72)+.031*sin(3*v+6*t)+.008*sin(5*v-3*t)+.009*cos(2*v+3*t)
  return c.map((x,i)=>x+r*(cos(v)*a[i]+sin(v)*b[i]))
 }
 function mesh(){
  let V=[],I=[],rows=360,cols=100,occluders=Array.from({length:60},(_,i)=>center(tau*i/60))
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
   let t=i*tau/rows,v=j*tau/cols,k=i*cols+j
   let p=surface(t,v),n=unit(cross(sub(surface(t,v+.001),surface(t,v-.001)),sub(surface(t+.001,v),surface(t-.001,v))))
   let shadow=0
   for(let c of occluders){
    let dx=c[0]-p[0],dy=c[1]-p[1],dz=c[2]-p[2],d2=dx*dx+dy*dy+dz*dz
    shadow+=max(0,dx*n[0]+dy*n[1]+dz*n[2])/(d2*d2+.019)
   }
   V.push(...p,...n,max(.16,Math.exp(-shadow*.056)))
   let l=i*cols+(j+1)%cols,m=(k+cols)%(rows*cols),q=(l+cols)%(rows*cols)
   I.push(k,l,m,m,l,q)
  }
  return {V:new Float32Array(V),I:new Uint16Array(I)}
 }
 // Painted studio light strips in reflection space.
 function studio(size){
  let bytes=new Uint8Array(size*size*4)
  const sat=x=>max(0,min(1,x)),soft=x=>sat(x)*sat(x)*(3-2*sat(x))
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   let u=2*i/size-1,v=2*j/size-1,d=sqrt(max(0,1-u*u-v*v))
   let x=2*u*d,y=2*v*d,z=2*d*d-1
   let h=y-.19*x+.14*sin(4*x+z*2)-.08*cos(z*4)+.05
   let a=.037+.23*pow(abs(y),3)+.12*(.5+.5*z)
   a+=soft((h-.04)*24)*(.84-.66*soft(h*2.3))
   a+=.62*soft((h-.6)*6)
   a+=.6*Math.exp(-abs(h+.19)*12)+.9*Math.exp(-abs(h+.265)*115)
   a+=.83*soft((-h-.68)*4.5)
   a*=1-.89*soft((x+.26*z-.28)*25)*(1-soft((x+.26*z-.72)*7))*soft((y+.02)*12)
   a+=.98*soft((.09-abs(x+.38*z+.48)) * 33)*soft((y+.55)*7)
   a+=.75*Math.exp(-abs(x+.29*z-.83)*40)
   a*=.76+.24*z
   let ice=pow(sat(1-abs(h+.46)*3.9),3)*sat(.7+.8*x)
   let idx=4*(j*size+i)
   bytes[idx]=255*sat(a*.97+.012*ice)
   bytes[idx+1]=255*sat(a*1.02+.18*ice)
   bytes[idx+2]=255*sat(a*1.11+.64*ice)
   bytes[idx+3]=255
  }
  return bytes
 }
 function axes(a,b,c){
  function rotate(x,y,z){
   let X=x*cos(b)+z*sin(b),Z=z*cos(b)-x*sin(b),Y=y*cos(a)-Z*sin(a)
   return [X*cos(c)-Y*sin(c),Y*cos(c)+X*sin(c),y*sin(a)+Z*cos(a)]
  }
  return [...rotate(1,0,0),...rotate(0,1,0),...rotate(0,0,1)]
 }
 return {mesh,studio,axes}
}
if(typeof module!=='undefined')module.exports=sculpture
