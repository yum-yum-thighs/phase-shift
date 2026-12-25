// Draw the static Flash-style scenery once per level.
const sky = document.querySelector('#landscape').getContext('2d');

function gradient(c,y,h,...colors) {
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
function box(c,x,y,w,h,r,fill,edge) {
  c.beginPath();
  c.roundRect(x,y,w,h,r);
  c.fillStyle=fill;
  c.fill();
  if(edge){
    c.strokeStyle=edge;
    c.lineWidth=3;
    c.stroke();
  }
}
function cloud(x,y,scale) {
  sky.save();
  sky.translate(x,y);
  sky.scale(scale,scale);
  sky.beginPath();
  sky.moveTo(-85,18);
  sky.bezierCurveTo(-122,12,-106,-35,-65,-30);
  sky.bezierCurveTo(-55,-88,32,-96,46,-40);
  sky.bezierCurveTo(74,-54,103,-30,100,-10);
  sky.bezierCurveTo(153,3,119,26,90,24);
  sky.closePath();
  sky.fillStyle=gradient(sky,-5,31,'#ffffff','#b1eaff');
  sky.fill();
  sky.restore();
}
export function paintLandscape(level) {
  const skies=[['#1186ed','#89e3ff','#fff'],['#4657ba','#96bbfb','#e6fffe'],['#6b3bb9','#fc8d80','#ffd274']];
  sky.fillStyle=gradient(sky,0,650,...skies[level]);
  sky.fillRect(0,0,1280,680);
  sky.save();
  const compact=matchMedia('(max-width:760px)').matches;
  sky.translate(compact?875:995,149);
  if(compact)sky.scale(1280/760,1);
  for(let i=0;i<16;i++){
    sky.rotate(Math.PI/8);
    sky.beginPath();
    sky.moveTo(0,0);
    sky.lineTo(1300,-57);
    sky.lineTo(1300,57);
    sky.fillStyle='#ffffff17';
    sky.fill();
  }
  box(sky,-64,-64,128,128,64,gradient(sky,-60,124,'#fffeb8','#ffce20'),'#fff9bd');
  sky.restore();
  for(const args of [[75,226,.8],[325,122,1.04],[703,265,.62],[1125,218,1.17],[1188,68,.48],[526,58,.36]])cloud(...args);
  const hills=[['#99d936','#3db953'],['#b9ebff','#54a7cf'],['#ac88cd','#664393']][level];
  for(let row=0;row<2;row++){
    for(let i=-1;i<=8;i++){
      const x=i*201+row*100,y=302+row*126+Math.sin(i*8)*58;
      box(sky,x,y,243,450,120,gradient(sky,y,310,hills[row],row?'#19655c':'#eaffd0'),'#ffffff66');
      box(sky,x+38,y+49,22,56,11,'#ffffff45');
      box(sky,x+72,y+30,13,28,7,'#ffffff45');
    }
  }
  for(let i=0;i<28;i++){
    const x=i*50-25,y=540+Math.cos(i*2)*23;
    box(sky,x,y,100,160,48,gradient(sky,y,70,hills[0],hills[1]));
  }
}

const surfaces=new Map();
export function drawRock(c,b) {
  const {x,y,w,h}=b;
  const key=w+'x'+h;
  if(!surfaces.has(key)){
    const tile=document.createElement('canvas');
    tile.width=w;tile.height=h;
    const t=tile.getContext('2d');
    t.fillStyle='#6a351e';
    t.fillRect(0,0,w,h);
    for(let j=8;j<h;j+=32){
      for(let i=-(j%64===8?0:24);i<w;i+=48){
        box(t,i+1,j+1,46,30,4,gradient(t,j,32,'#e3a15a','#bf7339','#9c512c'));
        t.fillStyle='#ffca7b';
        t.fillRect(i+5,j+3,35,2);
      }
    }
    const lip=Math.min(23,h);
    box(t,1,1,w-2,lip-2,4,gradient(t,0,lip,'#e9ff75','#89db0b','#409807'),'#305e03');
    t.fillStyle='#d7ff59';
    t.fillRect(4,3,w-8,3);
    if(h>30){
      for(let i=4;i<w-12;i+=17){
        const drop=7+Math.sin(i)*6;
        box(t,i,lip-6,10,drop+5,5,'#589e0a');
      }
    }
    surfaces.set(key,tile);
  }
  c.drawImage(surfaces.get(key),x,y);
}

export function drawGate(c,exit,time) {
  c.save();
  c.translate(exit.x+exit.w/2,exit.y+exit.h);
  box(c,-32,-101,64,101,[30,30,0,0],'#7b4215','#47250c');
  box(c,-25,-94,50,94,[24,24,0,0],gradient(c,-94,94,'#112244','#46d6ff'),'#ffcf57');
  box(c,-45,-142,90,33,5,gradient(c,-142,33,'#ff9b59','#df2500'),'#802500');
  c.font='bold 24px Arial';
  c.fillStyle='white';c.textAlign='center';
  c.fillText('EXIT',0,-117);
  c.translate(Math.sin(time*4)*4,-44);
  c.beginPath();
  for(const [x,y] of [[-16,-6],[0,-6],[0,-16],[18,0],[0,16],[0,6],[-16,6]])c.lineTo(x,y);
  c.closePath();c.fillStyle='#fff700';c.fill();
  c.restore();
}
