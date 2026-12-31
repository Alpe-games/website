(()=>{
const dialog=document.querySelector('#inspect'),open=document.querySelector('#look'),c=dialog.querySelector('canvas'),ctx=c.getContext('2d')
const game=document.getElementById('the-game')
if(!ctx||!dialog.showModal){
 if(location.hash==='#coin')game.scrollIntoView()
 return
}
// Two samples per axis, resolved with premultiplied alpha before compositing.
const buffer=document.createElement('canvas'),paint=buffer.getContext('2d')
if(!paint)return
let observer
let inspection
function loadInspection(){
 if(!inspection){
  observer?.disconnect()
  window.removeEventListener('scroll',loadIfVisible)
  inspection=import('./mesh.js')
   .then(({discoveryMesh,domains})=>setupInspection(discoveryMesh,domains))
   .catch(()=>false)
 }
 return inspection
}
function loadIfVisible(){
 const bounds=open.getBoundingClientRect()
 if(bounds.top<window.innerHeight && bounds.bottom>0)loadInspection()
}
async function followCoinLink(){
 if(location.hash!=='#coin')return
 game.scrollIntoView()
 if(await loadInspection() && location.hash==='#coin' && !dialog.open)open.click()
}
window.addEventListener('hashchange',followCoinLink)
for(const link of document.querySelectorAll('a[href="#the-game"]')){
 link.addEventListener('click',loadInspection)
}
if('IntersectionObserver' in window){
 observer=new IntersectionObserver(entries=>{
  if(entries.some(entry=>entry.intersectionRatio>0))loadInspection()
 },{threshold:.01})
 observer.observe(open)
}else{
 window.addEventListener('scroll',loadIfVisible,{passive:true})
 loadIfVisible()
}
followCoinLink()

function setupInspection(source,domains){
let n=0,frame,depth
function size(){
 const pixels=Math.min(900,Math.max(300,Math.round(c.clientWidth*devicePixelRatio)))
 if(n===pixels*2)return
 c.width=c.height=pixels
 n=buffer.width=buffer.height=pixels*2
 frame=paint.createImageData(n,n);depth=new Float32Array(n*n)
}
const verts=new Float32Array(source.length)
// Share area-weighted normals across one struck face. The punched walls
// use their own plane normals so a lip cannot bleed into the opening.
const groups=new Map(), normals=[], lighting=new Float32Array(source.length)
for(let i=0;i<source.length;i+=9){
 const ux=source[i+3]-source[i],uy=source[i+4]-source[i+1],uz=source[i+5]-source[i+2]
 const vx=source[i+6]-source[i],vy=source[i+7]-source[i+1],vz=source[i+8]-source[i+2]
 const normal=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx]
 for(let j=i;j<i+9;j+=3){
  if(domains[i/9]===-1||Math.abs(normal[2])<1e-12){normals.push(normal);continue}
  const id=domains[i/9]+'|'+source.slice(j,j+3).join(',')
  if(!groups.has(id))groups.set(id,[0,0,0])
  const v=groups.get(id)
  for(let k=0;k<3;k++)v[k]+=normal[k]
  normals.push(v)
 }
}
const unit=new Float32Array(source.length)
normals.forEach((shared,i)=>{
 const v=shared.slice()
 const mag=Math.hypot(...v)||1
 for(let k=0;k<3;k++)unit[3*i+k]=v[k]/mag
})
groups.clear();normals.length=0
let yaw=-.48,pitch=.19,drag,req=0
// Directional key and cool reflected fill on a software rasterized triangle mesh.
function draw(){
 req=0
 if(!dialog.open)return
 size()
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch)
 depth.fill(-Infinity);frame.data.fill(0)
 for(let i=0;i<source.length;i+=3){
  const x=source[i],y=source[i+1],z=source[i+2],z0=z*cy-x*sy
  const tx=unit[i],ty=unit[i+1],tz=unit[i+2],z1=tz*cy-tx*sy
  const nx=tx*cy+tz*sy,ny=z1*sx-ty*cx,nz=ty*sx+z1*cx
  const key=Math.max(0,-.55*nx-.58*ny+.60*nz)
  const rim=Math.max(0,.84*nx+.35*ny+.16*nz)
  lighting[i]=(.27+.91*key+.14*rim)*(.94+.14*y-.055*x)
  lighting[i+1]=key**8*36
  lighting[i+2]=rim
  verts[i]=(x*cy+z*sy)*.444*n+n*.5
  verts[i+1]=n*.5-(y*cx-z0*sx)*.444*n
  verts[i+2]=(y*sx+z0*cx)*.444*n
 }
 const edge=(x,y,u,v,row)=>v!==0 && (row-y)/v>=0 && (row-y)/v<=1?x+u*(row-y)/v:NaN
 for(let i=0;i<verts.length;i+=9){
  const x=verts[i],y=verts[i+1],z=verts[i+2],u=verts[i+3]-x,v=verts[i+4]-y,w=verts[i+5]-z,a=verts[i+6]-x,b=verts[i+7]-y,d=verts[i+8]-z
  const det=u*b-v*a
  if(det>=-1e-6)continue
  const X=Math.max(0,Math.floor(x+Math.min(0,u,a))),XX=Math.min(n-1,Math.ceil(x+Math.max(0,u,a)))
  const Y=Math.max(0,Math.floor(y+Math.min(0,v,b))),YY=Math.min(n-1,Math.ceil(y+Math.max(0,v,b)))
  // Restrict depth tests to the triangle span on each scanline.
  for(let py=Y;py<=YY;py++){
   const row=py+.5
   const e=edge(x,y,u,v,row),f0=edge(x,y,a,b,row),g0=edge(x+u,y+v,a-u,b-v,row)
   let left=Infinity,right=-Infinity
   if(Number.isFinite(e)){left=Math.min(left,e);right=Math.max(right,e)}
   if(Number.isFinite(f0)){left=Math.min(left,f0);right=Math.max(right,f0)}
   if(Number.isFinite(g0)){left=Math.min(left,g0);right=Math.max(right,g0)}
   if(left===Infinity)continue
   const end=Math.min(XX,Math.ceil(right))
   for(let px=Math.max(X,Math.floor(left)-1);px<=end;px++){
   const h=px-x+.5,k=py-y+.5,f=(b*h-a*k)/det,g=(u*k-v*h)/det
   if(f<-.00001||g<-.00001||f+g>1.00001)continue
   const j=py*n+px,Z=z+f*w+g*d
   if(Z<depth[j])continue
   depth[j]=Z
   const t=1-f-g
   const light=t*lighting[i]+f*lighting[i+3]+g*lighting[i+6]
   const shine=t*lighting[i+1]+f*lighting[i+4]+g*lighting[i+7]
   const rim=t*lighting[i+2]+f*lighting[i+5]+g*lighting[i+8]
   frame.data[4*j]=210*light+shine
   frame.data[4*j+1]=131*light+shine+rim*12
   frame.data[4*j+2]=82*light+shine+rim*22
   frame.data[4*j+3]=255
  }
 }
 }
 paint.putImageData(frame,0,0)
 ctx.clearRect(0,0,c.width,c.height)
 ctx.imageSmoothingEnabled=true
 ctx.drawImage(buffer,0,0,c.width,c.height)
}
function turn(dx,dy){
 yaw+=dx;pitch=Math.max(-1.35,Math.min(1.35,pitch+dy))
 if(!req)req=requestAnimationFrame(draw)
}
function reset(){yaw=-.48;pitch=.19;turn(0,0)}
open.onclick=()=>{
 dialog.showModal()
 document.querySelector('#gesture').textContent=matchMedia('(pointer:coarse)').matches?'Swipe sideways or tap the arrows.':'Drag to rotate, or use the arrows.'
 reset();c.focus({preventScroll:true})
}
window.addEventListener('resize',()=>{if(dialog.open)turn(0,0)})
dialog.querySelector('.close').onclick=()=>dialog.close()
dialog.addEventListener('close',()=>{drag=null;open.focus({preventScroll:true})})
c.onpointerdown=e=>{if(!e.isPrimary)return;c.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,e.pointerType!=='touch']}
c.onpointermove=e=>{
 if(!drag||!c.hasPointerCapture(e.pointerId))return
 if(!drag[2]){
  const dx=Math.abs(e.clientX-drag[0]),dy=Math.abs(e.clientY-drag[1])
  if(Math.max(dx,dy)<7)return
  if(dy>=dx){drag=null;return}
 }
 const scale=Math.PI/c.clientWidth
 turn((e.clientX-drag[0])*scale,e.pointerType==='touch'?0:(e.clientY-drag[1])*scale)
 drag=[e.clientX,e.clientY,true]
}
c.onpointercancel=c.onlostpointercapture=()=>drag=null
c.onkeydown=e=>{
 const steps={ArrowLeft:[-.22,0],ArrowRight:[.22,0],ArrowUp:[0,-.18],ArrowDown:[0,.18]}
 if(steps[e.key]){e.preventDefault();turn(...steps[e.key])}
 if(e.key==='Home'){e.preventDefault();reset()}
}
dialog.querySelector('.reset').onclick=reset
dialog.querySelector('.left').onclick=()=>turn(-.48,0)
dialog.querySelector('.right').onclick=()=>turn(.48,0)
open.disabled=false
return true
}
})()
