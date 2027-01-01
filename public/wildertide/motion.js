if('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
 const chest=document.getElementById('the-game')
 let wait
 const watch=new IntersectionObserver(([entry])=>{
   clearTimeout(wait)
   if(entry.intersectionRatio>=.8) wait=setTimeout(()=>{
     chest.classList.add('gust')
     watch.disconnect()
   },180)
 },{rootMargin:'0px',threshold:.8})
 watch.observe(document.getElementById('wind'))
}

// The plate and the HTML title stay fixed. All geometry below is in 920 × 518 plate space.
(()=>{
const canvas=document.querySelector('#ocean'), ctx=canvas.getContext('2d')
if(!ctx || !window.ResizeObserver || !window.IntersectionObserver) return
const header=canvas.parentElement, button=document.querySelector('#motion')
const reduced=matchMedia('(prefers-reduced-motion: reduce)'), portrait=matchMedia('(max-aspect-ratio:1/1)')
const tau=Math.PI*2, sin=Math.sin, cos=Math.cos
let W,H,dpr,topH,lowH,mask,clock=0,previous=null,frame=0,shown=false,paused=false
function track(points){
 // Catmull-Rom interpolation. Sample arc length so the lip doesn't accelerate at control points.
 const line=[], lengths=[0]
 for(let i=0;i<points.length-1;i++){
  const a=points[Math.max(0,i-1)], b=points[i], c=points[i+1], d=points[Math.min(points.length-1,i+2)]
  for(let n=0;n<24;n++){
   const t=n/24
   const p=b.map((v,k)=>v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k]))))
   const q=line.at(-1)
   if(q) lengths.push(lengths.at(-1)+Math.hypot(p[0]-q[0],p[1]-q[1]))
   line.push(p)
  }
 }
 let i=1
 return Array.from({length:321},(_,k)=>{
  const l=k/320*lengths.at(-1)
  while(i<line.length-1&&lengths[i]<l)i++
  const [x,y]=line[i-1], dx=line[i][0]-x,dy=line[i][1]-y,len=lengths[i]-lengths[i-1]
  return [x+dx*(l-lengths[i-1])/len,y+dy*(l-lengths[i-1])/len,-dy/len,dx/len]
 })
}
const lip=track([[-32,218],[34,171],[105,135],[164,136],[221,155],[266,187],[274,224],[259,244],[241,243],[238,237]])
const curl=track([[5,269],[49,227],[107,190],[155,169],[214,177],[252,199],[260,230]])
const tail=track([[-22,230],[2,274],[38,302],[88,342],[168,382],[269,420],[430,467]])
const cloud=track([[808,-60],[705,-15],[620,26],[558,91],[569,138],[640,182],[750,213],[861,223],[982,172]])
const bank=track([[1002,33],[887,66],[755,114],[688,163],[718,195],[809,216],[952,181]])
const wisp=track([[-62,-23],[70,21],[172,48],[292,88],[389,111]])
const far=track([[570,353],[694,337],[760,317],[797,308],[823,309],[868,315],[960,295]])
const water=[
 track([[-60,328],[70,405],[160,449],[335,532],[455,555]]),
 track([[-40,396],[85,459],[190,497],[365,554]]),
 track([[95,283],[179,343],[345,390],[553,423],[721,482],[980,543]]),
 track([[250,357],[510,363],[690,382],[811,398],[986,433]]),
 track([[485,386],[694,358],[814,352],[970,325]])]
function stroke(line,from,to,width,offset,alpha,color,phase=0,bend=0){
 const lo=Math.max(0,Math.ceil(from*320)),hi=Math.min(320,Math.floor(to*320))
 if(hi-lo<2||alpha<.002)return
 ctx.beginPath()
 for(let dir of [1,-1]){
  for(let i=dir===1?lo:hi;i>=lo&&i<=hi;i+=dir){
   const [x,y,nx,ny]=line[i], f=(i/320-from)/(to-from)
   const size=width*sin(Math.PI*f)*Math.min(1,(320-i)/35,i/15)*(.88+.12*sin(17*f+phase))
   const s=offset+dir*size+bend*sin(i*.039-phase)
   ctx.lineTo(x+nx*s,y+ny*s)
  }
 }
 ctx.closePath();ctx.fillStyle=color;ctx.globalAlpha=alpha*.78;ctx.fill()
}
function run(line,t,period,delay,len,width,offset,opacity,color,bend=0){
 const f=((t-delay)/period%1+1)%1,u=f*(1+len)-len
 stroke(line,u,u+len,width,offset,opacity*sin(Math.PI*f)**2,color,t*tau*7/36,bend)
}
// Single downward leader and a dimmer fork. One pulse with a slow local decay.
function lightning(t){
 const age=(t+18-2.6)%18
 if(age>1.18)return
 const mobile=portrait.matches,offset=mobile?0:(t>18?22:0)
 const x=mobile?640:745+offset,y=mobile?186:211+offset*.24
 const power=Math.min(1,age/.14)*Math.exp(-Math.max(0,age-.14)*4.6)*(1-age/1.18)
 ctx.save()
 ctx.translate(x,y)
 function pool(x,y,w,h,opacity){
  ctx.save();ctx.translate(x,y);ctx.scale(w,h)
  const g=ctx.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,'#def4ee');g.addColorStop(.4,'#7dbccb');g.addColorStop(1,'rgba(95,164,188,0)')
  ctx.globalAlpha=opacity*power;ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 pool(-6,1,112,52,.57);pool(-12,49,47,82,.31)
 const f=Math.min(1,Math.max(0,(age-.088)/.105))
 if(f>0){
  const length=(mobile?137:110)-offset*.23
  ctx.scale(1,length/110)
  ctx.beginPath();ctx.rect(-100,-3,200,114*f);ctx.clip()
  const bolt=new Path2D('M-3 -1 L-8 12 -6 15 -23 33 -14 31 -21 48 -18 50 -38 73 -29 70 -42 93 -41 98 -51 110 -39 98 -40 94 -26 68 -34 70 -15 50 -18 47 -10 28 -18 30 -3 15 -5 12 2 0 Z')
  const fork=new Path2D('M-18 49 L-3 56 1 66 13 74 9 75 22 87 7 75 10 74 -1 67 -5 57 -19 51 Z')
  const brightness=Math.min(1,age/.16)*Math.exp(-Math.max(0,age-.24)*7)
  ctx.shadowColor='#9ce1ec';ctx.shadowBlur=10*dpr
  ctx.globalAlpha=.6*brightness;ctx.fillStyle='#beedf2';ctx.fill(fork)
  ctx.globalAlpha=.96*brightness;ctx.fillStyle='#f7f4da';ctx.fill(bolt)
 }
 ctx.restore()
}
function paint(t,lower){
 const phase=t*tau/9
 // Long crests and shorter waves travel at different speeds, with near-field orbital lift.
 water.forEach((path,j)=>{
  const travel=phase*(j%2?5:4)/4+j*1.82
  const lift=(j<2?6:3)*sin(travel)
  for(let k=0;k<2;k++){
   const f=((travel/tau+k*.5)%1+1)%1, a=sin(Math.PI*f)**2
   stroke(path,f*1.6-.81,f*1.6-.06,14,lift,.20*a,'#031e29',travel,4)
   for(let z=0;z<4;z++)stroke(path,f*1.6-.86+.038*z,f*1.6-.09-.015*z,7-z,lift-12+z*2.7,a*(j<2?.13:.075),'#57abac',travel+z,4)
  }
 })
 if(lower)return
 lightning(t)
 // Wind-sheared edges follow the established curl. Larger shadow lobes take 36 seconds.
 for(let j=0;j<9;j++){
  const p=j%2?cloud:bank
  run(p,t,36,j*4,.48,18,j*3-14,.115,'#041d32',5)
  run(p,t,36,j*4+.8,.37,11-j%5,j*4-18,.115,'#91b6bf',5)
  run(p,t,36,j*4+1.35,.27,3,j*4-22,.16,'#a4bfbe',4)
 }
 for(let j=0;j<4;j++)run(wisp,t,18,j*4.5,.51,3+j,4*j-5,.17,'#e1c4a4',3)
 const lift=sin(phase), strength=.5+.5*cos(phase-1)
 stroke(lip,0,.8,20,-7-lift*4,.13*strength,'#ffdea5',phase,3)
 for(let j=0;j<5;j++){
  run(curl,t,9,j*1.8,.57,9,j*5-15,.21,'#61c2b9',5)
  run(tail,t,9,j*1.8,.48,6,j*4-9,.23,'#9bcec2',3)
  run(far,t,9,j*1.8,.44,4,j*2-5,.27,'#f1dfb2',3)
 }
 // Foam is released in connected tapered tongues, with a delayed return down the face.
 for(let j=0;j<7;j++){
  const off=j*2-9
  for(const beat of [0,4.7]){
   const f=((t-beat-.06*j+18)%9)/2.65
   if(f>=1)continue
   const u=1.28*f-.34
   stroke(lip,u,u+.36,6-j*.57,off-4*lift,.55*sin(Math.PI*f),'#fff1c8',j+phase,2)
   stroke(lip,u+.06,u+.26,1.8,off-5-4*lift,.48*sin(Math.PI*f),'#fff3d4',phase,2)
  }
  run(tail,t,4.5,1.7+j*.09,.36,2.4,off,.24,'#f8e4ba',2)
 }
}
function layer(t,y,h,scale,alignX,alignY,lower){
 ctx.save()
 ctx.beginPath();ctx.rect(0,y,W,h);ctx.clip()
 ctx.translate((W-920*scale)*alignX,y+(h-518*scale)*alignY)
 ctx.scale(scale,scale)
 paint(t,lower)
 ctx.restore()
 if(h!==H){
  const fade=ctx.createLinearGradient(0,y,0,y+h)
  fade.addColorStop(0,lower?'black':'transparent')
  fade.addColorStop(lower?.68:.55,'transparent')
  fade.addColorStop(1,lower?'transparent':'black')
  ctx.globalCompositeOperation='destination-out'
  ctx.fillStyle=fade;ctx.fillRect(0,y,W,h)
  ctx.globalCompositeOperation='source-over'
 }
}
function draw(t){
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H)
 if(reduced.matches||!mask||!header.isConnected)return
 ctx.save()
 if(portrait.matches && topH>0 && lowH>0){
  layer(t,0,topH,Math.max(W/920,topH/518),.27,.23,false)
  layer(t,H-lowH,lowH,lowH*3.4/518,.11,1,true)
 }else layer(t,0,H,Math.max(W/920,H/518),.60,.5,false)
 ctx.globalCompositeOperation='destination-out'
 ctx.drawImage(mask,0,0,W,H)
 ctx.restore()
}
function resize(){
 if(!header.isConnected || !header.clientWidth || !header.clientHeight)return
 W=header.clientWidth;H=header.clientHeight
 topH=parseFloat(getComputedStyle(header,'::before').height)
 lowH=parseFloat(getComputedStyle(header,'::after').height)
 dpr=Math.min(devicePixelRatio,1.5,1920/W)
 canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr)
 mask=document.createElement('canvas');mask.width=canvas.width;mask.height=canvas.height
 const m=mask.getContext('2d'),box=header.getBoundingClientRect()
 m.scale(dpr,dpr)
 // Keep moving strokes outside the lettering, even through the punched W.
 for(const el of header.querySelectorAll('nav,h1,small,h2,p,#opening a,button')){
  const r=el.getBoundingClientRect(),pad=el.matches('h1')?5:3
  const x=r.left-box.left-pad,y=r.top-box.top-pad,w=r.width+2*pad,h=r.height+2*pad
  m.shadowColor='black';m.shadowBlur=23*dpr
  for(let i=1;i<=5;i++){m.globalAlpha=.26;m.fillRect(x-3*i,y-3*i,w+6*i,h+6*i)}
  m.globalAlpha=1
  m.fillRect(x,y,w,h)
 }
 draw(clock)
}
function tick(now){
 if(previous!=null)clock=(clock+Math.min(.075,(now-previous)/1000))%36
 previous=now;draw(clock);frame=requestAnimationFrame(tick)
}
function sync(){
 cancelAnimationFrame(frame);previous=null
 button.hidden=reduced.matches
 if(reduced.matches)draw(0)
 else if(shown&&!document.hidden&&!paused)frame=requestAnimationFrame(tick)
}
button.onclick=()=>{
 paused=!paused
 button.textContent=paused?'▶':'Ⅱ'
 button.setAttribute('aria-label',paused?'Play motion':'Pause motion')
 document.body.classList.toggle('paused',paused)
 sync()
}
new IntersectionObserver(([e])=>{shown=e.isIntersecting;sync()}).observe(header)
const obs=new ResizeObserver(resize)
for(const el of [header,...header.querySelectorAll('img,nav,h2')])obs.observe(el)
document.fonts.ready.then(resize)
addEventListener('resize',resize)
reduced.addEventListener('change',()=>{sync();resize()})
document.addEventListener('visibilitychange',sync)
sync();resize()
})()

// Native lazy loading can request the whole journal on a short landscape screen.
// Prepare each illustration as the reader reaches the preceding section.
{
 const helm = document.querySelector('#helm')
 const log = document.querySelector('#captains-log')
 function reveal(section) {
  const img = section.querySelector('img[data-src]')
  if (!img) return
  img.srcset = img.dataset.srcset
  img.src = img.dataset.src
  delete img.dataset.srcset
  delete img.dataset.src
 }
 function follow(hash) {
  if (hash === '#captains-log' || hash === '#helm') reveal(hash === '#helm' ? helm : log)
 }
 for (const link of document.querySelectorAll('a[href^="#"]')) {
  link.addEventListener('click', () => follow(link.hash))
 }
 follow(location.hash)
 addEventListener('hashchange', () => follow(location.hash))
 if ('IntersectionObserver' in window) {
  const next = new Map([[document.querySelector('#the-game'), helm], [helm, log]])
  const observer = new IntersectionObserver(entries => {
   for (const entry of entries) {
    if (entry.intersectionRatio < .15) continue
    // A direct journal link can bring the helm into view from below.
    if (entry.target === helm) reveal(helm)
    reveal(next.get(entry.target))
    observer.unobserve(entry.target)
   }
  }, {threshold:.15})
  next.forEach((section, previous) => observer.observe(previous))
 } else {
  reveal(helm)
  reveal(log)
 }
}
