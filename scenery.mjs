// Paint the distant valley once, at one quarter resolution.
function paintValley() {
  const sky = document.createElement('canvas');
  sky.width = 400;
  sky.height = 170;
  const c = sky.getContext('2d');
  let seed = 19;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const horizon = c.createLinearGradient(0,20,0,122);
  ['#222345','#53467b','#a9668a','#f5907e','#ffbf86'].forEach(
    (color,i) => horizon.addColorStop(i/4,color)
  );
  c.fillStyle = horizon;
  c.fillRect(0,0,400,170);
  for (let i=0;i<145;i++) {
    c.fillStyle = i%5 ? '#ffe3d350' : '#fff8d9aa';
    c.fillRect(Math.floor(random()*400),20+Math.floor(random()*57),1,1);
  }
  const glow = c.createRadialGradient(168,74,15,168,74,60);
  glow.addColorStop(0,'#ff966077');
  glow.addColorStop(1,'#ff986000');
  c.fillStyle=glow;
  c.fillRect(108,14,120,120);
  for (let y=-21;y<=21;y++) {
    const r = Math.round(Math.sqrt(452-y*y));
    if (y>6 && y%4===0) continue;
    c.fillStyle = y<0 ? '#ffe2a4' : '#ffc18a';
    c.fillRect(168-r,74+y,2*r,1);
  }
  for (let i=0;i<35;i++) {
    const x=Math.floor(random()*400), y=45+Math.floor(random()*46);
    c.fillStyle='#ffc2a638';
    c.fillRect(x,y,10+Math.floor(random()*38),1);
    c.fillRect(x+6,y-1,12,1);
  }
  function pine(x,y,h) {
    c.fillRect(x,y-h,1,h+2);
    for(let j=2;j<h-1;j++) {
      const w=Math.floor(j*.21*(1-j%5*.1));
      c.fillRect(x-w,y-h+j,w*2+1,1);
    }
  }
  for (let layer=0;layer<4;layer++) {
    c.fillStyle=['#875478','#573f69','#343058','#202341'][layer];
    let noise=0;
    for(let x=0;x<400;x++) {
      noise=noise*.92+random()*3-1.5;
      const y=Math.floor(88+layer*19+noise+11*Math.sin(.042*x+layer*2)+
        5*Math.sin(.106*x+layer)-Math.abs(165-x)*.08);
      c.fillRect(x,y,1,170-y);
      if(layer>0 && random()<.38) pine(x,y,Math.floor(3+random()*layer*layer*3));
    }
  }
  return sky;
}

const valley = paintValley();
export function drawValley(ctx,camera) {
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(valley,-Math.round(camera*.25),0,1600,680);
  ctx.restore();
}

export function drawRock(ctx,b,ice) {
  const {x,y,w,h}=b;
  ctx.fillStyle='#141629';
  ctx.fillRect(x,y,w,h);
  if (b.kind==='ceiling') {
    ctx.fillRect(0,0,w,80);
    return;
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(x,y,w,h);
  ctx.clip();
  const edge=y===60;
  for(let i=0;i<w;i+=8) {
    const n=Math.abs(Math.sin((x+i)*31));
    ctx.fillStyle='#24233e';
    ctx.fillRect(x+i,y,8,10+Math.floor(n*7)*4);
    ctx.fillStyle='#41375c';
    ctx.fillRect(x+i,y,8,6+Math.floor(n*3)*4);
    if(!edge) {
      ctx.fillStyle=n>.5?'#72b1a5':'#599796';
      ctx.fillRect(x+i,y,8,n>.8?10:6);
      ctx.fillStyle='#a8d7b1';
      ctx.fillRect(x+i,y,8,2);
    }
  }
  for(let j=32;j<h;j+=20) {
    for(let i=0;i<w;i+=24) {
      const n=Math.sin((x+i)*3+j*9);
      if(n>.2) {
        ctx.fillStyle=n>.85?'#2b2845':'#201f37';
        ctx.fillRect(x+i,y+j,8,4);
        ctx.fillRect(x+i+8,y+j-4,4,4);
      }
    }
  }
  ctx.restore();
  if(edge || h<20 || y===80) return;
  for(let i=8;i<w-8;i+=4) {
    const n=Math.sin((x+i)*13);
    if(n<.25 || (b.kind==='ground' && ice.some(strip => x+i>=strip.x && x+i<=strip.x+strip.w))) continue;
    ctx.fillStyle=n>.9?'#91c2a0':'#529391';
    ctx.fillRect(x+i,y-4,4,4);
    if(n>.93) ctx.fillRect(x+i-4,y-8,4,4);
  }
}
