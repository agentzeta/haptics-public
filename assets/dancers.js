// Layered proscenium in a 1000 x 666.67 design space. The musical playhead
// drives the route, so a dropped frame cannot delay a gift or a hoof strike.
const tau=2*Math.PI;
const wrap=(n,span)=>((n%span)+span)%span;
export function route(b) {
  const leg=Math.floor((b+9.6)/20);
  const dir=leg%2===0?1:-1;
  const x= -727+wrap(b+9.6,20)*87;
  return {dir,x:dir===1?x:1000-x};
}
function shadow(c,x,y,r) {
  c.fillStyle='rgba(32,16,72,.36)';
  c.beginPath(); c.ellipse(x,y,r,8,0,0,tau); c.fill();
}
function gift(c,x,y,s,angle,colour) {
  c.save(); c.translate(x,y); c.rotate(angle); c.scale(s,s);
  const paint=c.createLinearGradient(-17,0,17,0);
  paint.addColorStop(0,colour);paint.addColorStop(.68,colour);paint.addColorStop(1,'#401434');
  c.fillStyle=paint;c.fillRect(-17,-14,34,28);
  c.fillStyle='#ffd98c';c.fillRect(-3,-14,6,28);c.fillRect(-18,-14,36,4);
  c.strokeStyle='#fff1ac';c.lineWidth=2;
  for(const k of [-1,1]){
    c.beginPath();c.ellipse(k*5,-18,6,3,k*.55,0,tau);c.stroke();
  }
  c.restore();
}
function glint(c,x,y,r) {
  c.fillStyle='#ffedac'; c.beginPath();
  c.moveTo(x-r,y);c.lineTo(x-r*.17,y-r*.17);c.lineTo(x,y-r*1.4);
  c.lineTo(x+r*.17,y-r*.17);c.lineTo(x+r,y);c.lineTo(x+r*.17,y+r*.17);
  c.lineTo(x,y+r*1.4);c.lineTo(x-r*.17,y+r*.17);c.closePath();c.fill();
}
function sprite(c,image,frame,x,y,w,foot) {
  const cell=image.width/2;
  const col=frame%2, row=Math.floor(frame/2);
  c.drawImage(image,col*cell+1,row*cell+1,cell-2,cell-2,x,y-w*foot,w,w);
}
export function mountDance(canvas) {
  const c=canvas.getContext('2d');
  const art=['sleigh','horses','stags'].map(file=>{
    const img=new Image();
    img.src=new URL('./'+file+'.png',import.meta.url);
    return img;
  });
  let loaded=false,resting=false,clock=0,last=0;
  Promise.all(art.map(im=>im.decode())).then(()=>{loaded=true;}).catch(()=>{
    canvas.parentElement.setAttribute('aria-label','Moonlit Alpine church');
  });
  return (time,levels,beat,quiet)=>{
    if(!loaded || (resting && quiet)) return;
    const [sleigh,horses,stags]=art;
    const dt=Math.min(70,time-last); last=time;
    const power=Math.min(1,(levels.left.low+levels.right.mid)*2);
    resting=quiet;
    clock=quiet?0:beat??clock+dt*(.001+.001*power);
    const b=clock;
    const {x,dir}=route(b);
    c.setTransform(1.5,0,0,1.5,0,0);
    c.clearRect(0,0,1000,667);
    // Stags in the middle distance. Each frame has a different neck pose.
    for(let i=0;i<2;i++) {
      const nod=quiet?0:Math.round(1.5-1.5*Math.cos(Math.PI*(b-i*.32)));
      const dx=i?926:845, dy=i?456:478, size=i?135:169;
      shadow(c,dx,dy,size*.35);
      sprite(c,stags,nod,dx-size*.5,dy,size,.947);
    }
    // Parcels travel on a ballistic arc from the actual launch position.
    for(let slot=0;slot<8;slot++) {
      const i=slot%4;
      const cue=slot<4 ? i*2+.75 : 13.75+i*2;
      const launched=cue+Math.floor((b-cue)/40)*40;
      const age=b-launched;
      if(quiet || launched<0 || age>11) continue;
      const start=route(launched);
      const u=Math.min(1,age/2.65);
      const end=[779,865,821,913][i];
      const px=(start.x+start.dir*58)*(1-u)+end*u;
      const bounce=Math.max(0,Math.min(1,(age-2.65)*2.5));
      const py=387+u*(107+i%2*10)-4*175*u*(1-u)-10*Math.sin(Math.PI*bounce);
      c.globalAlpha=Math.min(1,11-age);
      if(u===1) shadow(c,end,py+12,18);
      gift(c,px,py,1.18-.32*u,tau*u,['#b63249','#384c91','#9e3b82','#18706a'][i]);
      if(age<3.3) for(let k=0;k<6;k++){
        const a=k*tau/6+age;
        glint(c,px+Math.sin(a)*30,py+Math.cos(a)*30,2+2*Math.sin(a*2));
      }
      c.globalAlpha=1;
    }
    // The carriage and traces share an origin. Horses keep separate strides.
    c.save();c.translate(x,0);c.scale(dir,1);
    shadow(c,187,595,179);
    shadow(c,531,588,134);
    if(!quiet) for(let k=0;k<31;k++){
      const t=wrap(b+k*.63,1);
      c.globalAlpha=1-t;
      glint(c,60-t*155,588-Math.sin(Math.PI*t)*(18+k%7*8),1+k%4);
    }
    c.globalAlpha=1;
    // Pivot the hand independently just inside the fur cuff.
    c.save();
    c.translate(0,349+Math.sin(tau*b)*2);
    c.scale(.756,.756);
    const wavingHand=new Path2D('M366 12H436V84L402 81L380 64L366 62Z');
    const body=new Path2D('M366 12H436V84L402 81L380 64L366 62Z');
    body.rect(0,0,500,334);
    c.save();c.clip(body,'evenodd');c.drawImage(sleigh,0,0,500,333.33);c.restore();
    c.translate(392,71);c.rotate(.21*Math.sin(Math.PI*b));c.translate(-392,-71);
    c.clip(wavingHand);c.drawImage(sleigh,0,0,500,333.33);
    c.restore();
    for(let i=0;i<2;i++){
      const stride=b+i*.46, phase=wrap(stride,1);
      const frame=quiet?1:Math.floor(phase*4);
      const w=i?303:283, hx=i?364:440;
      const ground=(i?601:566)-(quiet?0:Math.sin(phase*2*tau)*2.6);
      c.save();
      if(!i) c.filter='brightness(80%)';
      sprite(c,horses,frame,hx,ground,w,[.84,.84,.835,.84][frame]);
      c.restore();
    }
    for(let j=0;j<2;j++) {
      c.beginPath();c.moveTo(302,470+j*5);
      c.quadraticCurveTo(420,503+j*6,538,474+j*6);
      c.strokeStyle=j?'#422037':'#683327';c.lineWidth=2.8;c.stroke();
    }
    glint(c,337,509,5+2*Math.cos(tau*b));
    c.restore();
  };
}
