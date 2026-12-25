import {Game,LEVELS,PHASES,COLORS} from './game-core.mjs';
import {renderMatter} from './matter-renderer.mjs';
import {worldPoint} from './viewport.mjs';
const $=s=>document.querySelector(s);
const canvas=$('#game'),ctx=canvas.getContext('2d');
function sizeCanvas(){canvas.width=matchMedia('(max-width: 760px)').matches?760:1280;canvas.style.aspectRatio=`${canvas.width} / ${canvas.height}`;}
sizeCanvas();window.addEventListener('resize',sizeCanvas);
const game=new Game();
let molecules=false;
const inspect=$('#inspect');
function toggleMolecules(){
  molecules=!molecules;
  inspect.setAttribute('aria-pressed',String(molecules));
}
inspect.onclick=toggleMolecules;
let paused=false,time=0,accumulator=0,last=performance.now(),camera=0,toastUntil=0,particles=[],audioContext,sound=false,shake=0;
const input={left:false,right:false,down:false,up:false};
function pointerWorld(e){return worldPoint(canvas.getBoundingClientRect(),canvas.width,canvas.height,e.clientX,e.clientY,camera);}
canvas.addEventListener('pointerdown',e=>{if(paused||game.won)return;const point=pointerWorld(e);if(!point.inside)return;let best=null,distance=65;for(const p of game.particles){const d=Math.hypot(p.x-point.x,p.y-point.y);if(d<distance){distance=d;best=p;}}if(best){e.preventDefault();canvas.setPointerCapture(e.pointerId);input.grab={index:best.id,...point};canvas.focus({preventScroll:true});}});
canvas.addEventListener('pointermove',e=>{if(input.grab)Object.assign(input.grab,pointerWorld(e));});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>input.grab=null);
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
let finished=[];try{finished=JSON.parse(localStorage.getItem('phase-shift-finished')||'[]');if(!Array.isArray(finished))finished=[];finished=finished.filter(i=>Number.isInteger(i)&&i>=0&&i<LEVELS.length);}catch{}
for(let i=0;i<LEVELS.length;i++){const b=document.createElement('button');b.title=`Room ${i+1}: ${LEVELS[i].title}`;b.setAttribute('aria-label',b.title);b.onclick=()=>load(i);$('#room-tabs').append(b);}
function load(i){game.load(i);paused=false;camera=0;particles=[];accumulator=0;toastUntil=0;$('#toast').classList.remove('visible');clearInput();$('#overlay').hidden=true;$('#pause').textContent='Ⅱ';$('#pause').setAttribute('aria-label','Pause game');$('#room-title').dataset.number=String(i+1).padStart(2,'0');$('#room-title').textContent=game.level.title;$('#caption').textContent=game.level.caption;syncHud();canvas.focus({preventScroll:true});}
function syncHud(){
  const action = game.player.phase==='gas'?'Puff':game.player.phase==='liquid'?'Splash':game.player.shape==='sled'?'Slide':'Jump';
  $('#action').textContent=action;
  $('[data-control="action"]').textContent=action;
  document.querySelectorAll('.phase').forEach(b=>{const active=b.dataset.phase===game.player.phase;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});document.querySelectorAll('#room-tabs button').forEach((b,i)=>{b.classList.toggle('active',game.index===i);b.classList.toggle('complete',finished.includes(i));b.textContent=finished.includes(i)?'✓':String(i+1);b.setAttribute('aria-label',`Room ${i+1}: ${LEVELS[i].title}${finished.includes(i)?', completed':''}`);b.setAttribute('aria-current',game.index===i?'step':'false');});$('#collected').textContent=`✦ ${game.collected.size} / 3`;}
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('visible');toastUntil=performance.now()+4200;}
function clearInput(){for(const key in input)input[key]=false;}
function phase(phase){if(!paused&&!game.won)game.shift(phase);drainEvents();canvas.focus({preventScroll:true});}
document.querySelectorAll('.phase').forEach(b=>b.onclick=()=>phase(b.dataset.phase));
$('#restart').onclick=()=>load(game.index);
function setPaused(value){if(game.won)return;paused=value;clearInput();$('#pause').textContent=value?'▶':'Ⅱ';$('#pause').setAttribute('aria-label',value?'Resume game':'Pause game');if(value){showOverlay('ROOM '+(game.index+1),'Paused',game.level.title,'Resume',()=>setPaused(false));}else{$('#overlay').hidden=true;canvas.focus({preventScroll:true});}}
$('#pause').onclick=()=>setPaused(!paused);
$('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('.game-shell').requestFullscreen();}catch{toast('Fullscreen is unavailable in this browser.');}canvas.focus({preventScroll:true});};
$('#sound').onclick=()=>{try{sound=!sound;if(sound){audioContext??=new (window.AudioContext||window.webkitAudioContext)();audioContext.resume().catch(()=>{});tone(420,.12);}}catch{sound=false;toast('Audio is unavailable. ');}$('#sound path').setAttribute('d','M3 9h4l5-5v16l-5-5H3z '+(sound?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 10l5 5m0-5-5 5'));$('#sound').setAttribute('aria-label',sound?'Disable sound':'Enable sound');$('#sound').setAttribute('aria-pressed',String(sound));};
function tone(freq,duration=.1,type='sine'){if(!sound||!audioContext)return;const osc=audioContext.createOscillator(),gain=audioContext.createGain();osc.type=type;osc.frequency.setValueAtTime(freq,audioContext.currentTime);osc.frequency.exponentialRampToValueAtTime(freq*1.3,audioContext.currentTime+duration);gain.gain.setValueAtTime(.045,audioContext.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+duration);osc.connect(gain);gain.connect(audioContext.destination);osc.start();osc.stop(audioContext.currentTime+duration);}
function showOverlay(kicker,title,body,button,action){$('#overlay-kicker').textContent=kicker;$('#overlay-title').textContent=title;$('#overlay-body').textContent=body;$('#overlay-action').innerHTML=`${button} <span>→</span>`;$('#overlay-action').onclick=action;$('#overlay').hidden=false;$('#overlay-action').focus({preventScroll:true});}
function burst(x,y,color,count=18){for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=30+Math.random()*100;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,color,life:.7+Math.random()*.3,max:1,r:1+Math.random()*2});}}
function drainEvents(){if(!game.events.length)return;for(const event of game.events.splice(0)){if(event.type==='shift'){tone({solid:260,liquid:390,gas:520}[event.phase],.15);}if(event.type==='blocked')toast(event.text);if(event.type==='collect'){tone(800,.15);burst(event.x,event.y,'#edcf86',14);}if(event.type==='jump')tone(220,.12);if(event.type==='splash')tone(340,.2);if(event.type==='puff')tone(520,.2);if(event.type==='dash'){tone(180,.2);if(!reducedMotion)shake=2;}if(event.type==='win'){tone(660,.5);if(!finished.includes(game.index)){finished.push(game.index);try{localStorage.setItem('phase-shift-finished',JSON.stringify(finished));}catch{}}clearInput();const final=game.index===LEVELS.length-1;showOverlay(game.level.title,finished.length===LEVELS.length?'All rooms clear':'Room clear',`${game.collected.size}/3 sparks · ${game.shifts} phase changes · ${Math.round(game.elapsed)}s`,final?'Play again':'Next room',()=>load(final?0:game.index+1));}}syncHud();}
const movement={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'down',KeyS:'down',ArrowUp:'up',KeyW:'up'};
window.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||$('#help-dialog').open)return;if(e.code==='Space'&&e.target.tagName==='BUTTON')return;if(movement[e.code]){e.preventDefault();if(!paused)input[movement[e.code]]=true;}if(['Space','KeyE','KeyR','Digit1','Digit2','Digit3','Escape','KeyH','KeyM'].includes(e.code)){e.preventDefault();if(e.repeat)return;if(e.code==='Escape')setPaused(!paused);else if(e.code==='KeyR')load(game.index);else if(e.code==='KeyH')$('#hint').click();else if(e.code==='KeyM')toggleMolecules();else if(!paused&&!game.won){if(e.code==='Space')game.action();if(e.code==='KeyE')game.cycle();if(e.code.startsWith('Digit'))game.shift(PHASES[Number(e.code.slice(-1))-1]);drainEvents();}}});
window.addEventListener('keyup',e=>{if(movement[e.code]){e.preventDefault();input[movement[e.code]]=false;}});
window.addEventListener('blur',()=>{clearInput();if(!game.won&&!$('#help-dialog').open)setPaused(true);});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!game.won)setPaused(true);});
document.querySelectorAll('[data-control]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(paused||game.won)return;const k=b.dataset.control;if(k==='action')game.action();else input[k]=true;});const release=()=>{if(b.dataset.control!=='action')input[b.dataset.control]=false;};b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release);b.addEventListener('lostpointercapture',release);});
$('#hint').onclick=()=>{
  if(paused||game.won)return;
  toast(game.level.hint);
  canvas.focus({preventScroll:true});
};
let resumeAfterHelp=false;
$('#help').onclick=()=>{resumeAfterHelp=!paused&&!game.won;if(resumeAfterHelp)setPaused(true);$('#help-dialog').showModal();};
$('#help-dialog').addEventListener('close',()=>{if(resumeAfterHelp)setPaused(false);resumeAfterHelp=false;});

function roundRect(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}}
function line(x1,y1,x2,y2,color,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.lineWidth=1;}
function text(str,x,y,color,size,align){ctx.fillStyle=color;ctx.font=`bold ${size}px monospace`;ctx.textAlign=align;ctx.fillText(str,x,y);ctx.textAlign="left";}
import {drawValley,drawRock} from './scenery.mjs';
function drawBlock(b){
  if(b.kind==='grate'){roundRect(b.x,b.y,b.w,b.h,4,'#28424333','#79bfc255');for(let y=b.y;y<b.y+b.h;y+=20){ctx.fillStyle='#82d9df77';ctx.fillRect(b.x,y,b.w,5);}return;}
  if(b.kind==='sieve'){roundRect(b.x,b.y,b.w,b.h,1,'#806d49','#e7c57c');for(let x=b.x+3;x<b.x+b.w;x+=5)line(x,b.y+2,x,b.y+b.h-2,'#debf7988');return;}
  drawRock(ctx,b,game.level.ice);
}
function drawMold(m){ctx.fillStyle='#82d9df12';ctx.fillRect(m.x,m.y,m.w,m.h);ctx.fillStyle='#82d9df';if(game.player.phase==='solid'){ctx.setLineDash([3,3]);line(m.x,m.y,m.x,m.y+m.h,'#82d9df66');line(m.x+m.w,m.y,m.x+m.w,m.y+m.h,'#82d9df66');ctx.setLineDash([]);}else{ctx.fillRect(m.x-4,m.y,4,m.h);ctx.fillRect(m.x+m.w,m.y,4,m.h);}line(m.x,m.y+m.h-2,m.x+m.w,m.y+m.h-2,'#82d9df',2);ctx.setLineDash([4,5]);line(m.x+4,m.y,m.x+m.w-4,m.y,'#82d9df55');ctx.setLineDash([]);}
function drawPortal(exit){const x=exit.x+exit.w/2,y=exit.y+exit.h/2;const g=ctx.createRadialGradient(x,y,2,x,y,85);g.addColorStop(0,'#d6f48626');g.addColorStop(1,'#d6f48600');ctx.fillStyle=g;ctx.fillRect(x-85,y-85,170,170);roundRect(exit.x,exit.y,exit.w,exit.h,25,'#b4d27308','#d6f486');roundRect(exit.x+7,exit.y+7,exit.w-14,exit.h-14,20,null,'#bed87555');ctx.setLineDash([3,8]);roundRect(exit.x-6,exit.y-6,exit.w+12,exit.h+12,31,null,'#bed87533');ctx.setLineDash([]);ctx.globalAlpha=.55+Math.sin(time*2)*.2;ctx.fillStyle='#d6f486';ctx.beginPath();ctx.moveTo(x+8,y);ctx.lineTo(x-5,y-9);ctx.lineTo(x-5,y+9);ctx.closePath();ctx.fill();ctx.globalAlpha=1;text('EXIT',x,exit.y-18,'#e0ff92',15,'center');}
function drawSpark(s,i){if(game.collected.has(i))return;const y=s.y+(reducedMotion?0:Math.sin(time*2+i)*4);const g=ctx.createRadialGradient(s.x,y,1,s.x,y,25);g.addColorStop(0,'#ecd08a33');g.addColorStop(1,'#ecd08a00');ctx.fillStyle=g;ctx.fillRect(s.x-25,y-25,50,50);ctx.strokeStyle='#693946';ctx.fillStyle='#ffdf83';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(s.x,y-8);ctx.lineTo(s.x+4,y-2);ctx.lineTo(s.x+8,y);ctx.lineTo(s.x+3,y+3);ctx.lineTo(s.x,y+8);ctx.lineTo(s.x-3,y+3);ctx.lineTo(s.x-8,y);ctx.lineTo(s.x-4,y-2);ctx.closePath();ctx.fill();ctx.stroke();ctx.lineWidth=1;}
function drawPlayer(){renderMatter(ctx,game,time,{molecules});}
function draw(){drawValley(ctx,camera);const target=Math.max(0,Math.min(game.level.width-canvas.width,game.center.x-canvas.width*.5));camera+=(target-camera)*.09;ctx.save();ctx.translate(-camera+(shake?Math.sin(time*70)*shake:0),0);game.level.blocks.forEach(drawBlock);for(const i of game.level.ice){line(i.x,i.y-1,i.x+i.w,i.y-1,'#b9e7dd',3);for(let x=i.x+15;x<i.x+i.w;x+=35)line(x,i.y+5,x+10,i.y+5,'#a0d6c877',1);}game.level.molds.forEach(drawMold);drawPortal(game.level.exit);game.level.sparks.forEach(drawSpark);
  drawPlayer();for(const p of particles){ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;ctx.restore();
  const caption = game.index===0 && game.center.x>510 && game.center.x<875
    ? 'Switch to liquid to pass through the blue grate.'
    : game.inMold
    ? game.player.h<28?'Freeze now to make thin ice.':'Let the water spread across the tray.'
    : game.player.shape==='sled'&&game.player.phase==='solid'
      ? 'Move right and slide under the wall.' : game.level.caption;
  if ($('#caption').textContent!==caption) $('#caption').textContent=caption;
}
function frame(now){let dt=Math.min((now-last)/1000,.1);last=now;time+=reducedMotion?0:dt;if(!paused&&!game.won){accumulator+=dt;while(accumulator>=1/120){game.step(1/120,input);accumulator-=1/120;}drainEvents();}else accumulator=0;if(!paused)for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=35*dt;p.life-=dt;}particles=particles.filter(p=>p.life>0);shake=Math.max(0,shake-dt*6);if(now>toastUntil)$('#toast').classList.remove('visible');draw();requestAnimationFrame(frame);}
load(0);
requestAnimationFrame(frame);
