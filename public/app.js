/* Vaultillion, the player's side. Scores come from the server, so changing anything here changes nothing on the leaderboard. */
{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const N=5,SEC=90,PR=[[75,'$1 thousand'],[175,'$1 million'],[275,'$1 billion'],[350,'$100 billion'],[425,'$1 trillion']];
let set=[],heist=1,run=[],busy=false,ready=false,note='Waking MIDAS up…',s='home',timer=0,left=SEC,timed=true,draft='',after=null,vandy=new URLSearchParams(location.search).has('vandy'),sections=false,told=false;
const camefrom=(()=>{const p=new URLSearchParams(location.search).get('from');if(p)return p.toLowerCase();try{const h=new URL(document.referrer).hostname.replace(/^www\./,'');return h===location.hostname?'':h}catch{return ''}})();
const text=q=>set.find(x=>x.id===q)?.text||'',cue=q=>set.find(x=>x.id===q)?.cue||'';
const total=()=>run.reduce((a,r)=>a+r.s,0);
const prize=()=>{const t=total(),i=Math.max(PR.findLastIndex(p=>t>=p[0]),run.some(r=>r.laugh)?2:-1);return i<0?'$0':PR[i][1]};
async function api(path,body){let r;try{r=await fetch('/api/'+path+(vandy?(path.includes('?')?'&':'?')+'vandy':''),body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})}catch{throw Error('No connection. Check your internet and try again.')}
 const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Something jammed. Try again in a moment.');return d}

/* sound effects, made in the browser: "win" is a vault bolt, a cash register and coins; "up" is a lift bell; "no" is a dull clunk */
let ac,sound=true;try{sound=localStorage.getItem('sound')!=='off'}catch{}
const wake=()=>{if(!sound)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume().catch(()=>{})}catch{}};
function sfxOn(c,out,kind,len=1){
 const t0=c.currentTime+.04,noise=c.createBuffer(1,c.sampleRate*.2,c.sampleRate),d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const env=(t,peak,len)=>{const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+len);g.connect(out);return g};
 const tone=(t,f,peak,len,type='sine',to=f)=>{const o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+len);o.connect(env(t,peak,len));o.start(t);o.stop(t+len+.02)};
 const hiss=(t,f,peak,len)=>{const n=c.createBufferSource(),b=c.createBiquadFilter();n.buffer=noise;b.type='bandpass';b.frequency.value=f;b.Q.value=1.2;n.connect(b);b.connect(env(t,peak,len));n.start(t)};
 const bell=(t,f,p)=>[[1,p,1.1],[2.01,p*.5,.7],[3.02,p*.25,.4]].forEach(([m,q,l])=>tone(t,f*m,q,l));
 if(kind==='no'){tone(t0,150,.6,.22,'sine',60);hiss(t0,400,.3,.08);return}
 if(kind==='up'){bell(t0,1175,.25);bell(t0+.17,1568,.25);return}
 if(kind==='tick'){tone(t0,880,.2,.06,'square');return}
 if(kind==='dig'){const n=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain(),o=c.createOscillator();n.buffer=noise;n.loop=true;b.type='lowpass';b.frequency.value=420;g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(.5,t0+.15);g.gain.setValueAtTime(.5,t0+Math.max(.2,len-.2));g.gain.linearRampToValueAtTime(.0001,t0+len);o.type='square';o.frequency.setValueAtTime(48,t0);o.frequency.linearRampToValueAtTime(30,t0+len);n.connect(b);o.connect(b);b.connect(g);g.connect(out);n.start(t0);o.start(t0);n.stop(t0+len);o.stop(t0+len);return}
 tone(t0,130,.8,.28,'sine',45);hiss(t0,700,.6,.1);for(let i=0;i<4;i++)hiss(t0+.24+i*.055,2600,.5,.035);
 bell(t0+.5,2093,.32);bell(t0+.58,2637,.32);
 for(let i=0;i<11;i++)tone(t0+.85+i*.065+Math.random()*.03,2600+Math.random()*1900,.12,.13,'triangle')
}
const sfx=(kind,len)=>{if(!sound||!ac)return;try{const o=ac.createGain();o.gain.value=.5;o.connect(ac.destination);sfxOn(ac,o,kind,len)}catch{}};
/* ---- pixel art ---- */
const T=[['Loose change',0,'Everybody says that.'],['Wad of cash',26,'Not bad. A few people thought of it.'],['Gold bar',46,'Uncommon. That one has some weight.'],['Vault diamond',66,'Rare. Hardly anyone digs this up.'],['One in a Vaultillion',90,'MIDAS laughed. Nobody forgets this one.']];
const tierOf=r=>r.laugh?4:Math.min(3,T.findLastIndex(t=>r.s>=t[1]));
const PAL={k:'#1a0b12',g:'#8d8796',l:'#d9d3dc',w:'#ffffff',y:'#ffc53d',o:'#cf8420',Y:'#ffe88f',G:'#4f9a4a',e:'#8fd16a',d:'#2f6b38',c:'#7de3e0',C:'#d3fbf5',b:'#3aa3b5',p:'#ff7ad9',r:'#e0452f'};
const COON=['..kk........kk..','.kllk......kllk.','.kglgkkkkkkglgk.','.kggggggggggggk.','kgglllggggllllgk','kkkkkkkggkkkkkkk','kkwwkkkggkkkwwkk','kkwkkkkllkkkwkkk','kgkkkllllllkkkgk','.kgllllkklllllk.','..kkllllllllkk..','...kkkkkkkkkk...'];
const ART=[
 ['................','................','................','.....kkkkkk.....','...kkooooookk...','..kooyyyyyyook..','..koyyooooyyok..','.koyyoyyyyoyyok.','.koyyoyyyyoyyok.','..koyyooooyyok..','..kooyyyyyyook..','...kkooooookk...','.....kkkkkk.....','................','................','................'],
 ['................','................','..kkkkkkkkkkkk..','.keeeeeeeeeeeek.','.keGGGeeeeGGGek.','.keGeewwwweeGek.','.keGewGGGGweGek.','.keGeewwwweeGek.','.keGGGeeeeGGGek.','.keeeeeeeeeeeek.','.kddddddddddddk.','.keeeeeeeeeeeek.','.kddddddddddddk.','..kkkkkkkkkkkk..','................','................'],
 ['................','................','................','................','....kkkkkkkkkk..','...kYYYYYYYYyk..','..kYYYYYYYYyok..','.kkkkkkkkkkook..','.kyyyyyyyykook..','.kyYYYYyyykook..','.kyyyyyyyykok...','.kooooooookk....','.kkkkkkkkkk.....','................','................','................'],
 ['................','................','...kkkkkkkkkk...','..kCCcCCCCcbbk..','.kCCcCCCCCCcbbk.','kccccccccccccbbk','kkkkkkkkkkkkkkkk','.kCCcccccccbbbk.','..kCCccccccbbk..','...kCcccccbbk...','....kCcccbbk....','.....kccbbk.....','......kcbk......','.......kk.......','................','................'],
 ['p......yy......p','.p....yYYy....p.','......yYYy......','y....yYYYYy....y','yy..yyYYYYyy..yy','yYyyYYYYYYYYyyYy','yYYYYYYYYYYYYYYy','.yYYkkYYYYkkYYy.','.yYYkwYYYYkwYYy.','.yYYYYYYYYYYYYy.','.yYYkYYYYYYkYYy.','.oyYYkkkkkkYYyo.','..oyYYYYYYYYyo..','p..oooooooooo..p','.p............p.','p..............p']];
const sprite=(c,a,x,y,s=1)=>a.forEach((row,j)=>{for(let i=0;i<row.length;i++){const q=PAL[row[i]];if(q){c.fillStyle=q;c.fillRect(x+i*s,y+j*s,s,s)}}});
const icon=(cv,i)=>{cv.width=cv.height=16;sprite(cv.getContext('2d'),ART[i],0,0)};
const h2=(x,y)=>{let n=Math.imul(x*374761393+y*668265263,1274126177);n^=n>>>13;return((Math.imul(n,1103515245)>>>8)%1000)/1000};
const cv=$('cv'),tx=$('tx'),scr=cv.getContext('2d',{alpha:false}),tt=tx.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const M=2;let c=scr,L=[],last=0,txt='',S=4,W=0,H=0,dpr=1,depth=0,from=0,goal=0,t0=0,dur=0,cam=0,anchor=.52,mood='bored',mark=null,onLand=null,shake=0,bits=[];
function size(){const w=innerWidth,h=innerHeight;S=w<600?3:h<560?3:4;W=Math.ceil(w/S);H=Math.ceil(h/S);cv.width=W;cv.height=H;cv.style.width=W*S+'px';cv.style.height=H*S+'px';dpr=Math.min(1.5,devicePixelRatio||1);tx.width=w*dpr;tx.height=h*dpr;txt='';layers()}
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{size();paint(performance.now())},80)});
/* the scenery never changes, so each part is drawn once and then only copied */
const SK=460,layer=(h,f)=>{const k=document.createElement('canvas');k.width=W;k.height=h;c=k.getContext('2d');f();c=scr;return k};
function layers(){L=Z.map((z,i)=>layer(ZH,()=>{zone(i,0,0,ZH);for(let k=0;k<W;k+=6){const q=2+h2(k,i)*5;R(i?Z[i-1][1]:'#3a1a26',k,0,6,q+(i?0:3))}}));L.sky=layer(SK,()=>{sky(SK);bank(SK)});L.coon=layer(12,()=>sprite(c,COON,0,0))}
const R=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
const disc=(col,x,y,r)=>{c.fillStyle=col;for(let j=-r;j<=r;j++){const w=Math.floor(Math.sqrt(r*r-j*j+r*.6));c.fillRect(Math.round(x-w),Math.round(y+j),w*2,1)}};
function midas(x,y,m,t){disc('#1a0b12',x,y,27);disc('#4c565b',x,y,26);disc('#aab4b8',x,y,23);disc('#8a969b',x+2,y+2,20);disc('#b9c3c6',x-1,y-1,19);
 for(let i=0;i<8;i++){const a=i*Math.PI/4+.39;R('#ffc53d',x+21*Math.cos(a)-1,y+21*Math.sin(a)-1,3,3)}
 R('#1a0b12',x-15,y-11,30,11);const up=m==='laugh';for(const s of[-9,5]){if(up){R('#ffc53d',x+s,y-7,4,1);R('#ffc53d',x+s-1,y-6,1,2);R('#ffc53d',x+s+4,y-6,1,2)}else{R('#ffc53d',x+s,y-(m==='bored'?5:8),5,m==='bored'?3:6);R('#1a0b12',x+s+2,y-5,2,2)}}
 if(up){R('#1a0b12',x-8,y+4,16,8+(Math.floor(t/120)%2)*2);R('#ffc53d',x-5,y+8,3,3);R('#ffc53d',x+2,y+7,3,3)}else{R('#cf8420',x-6,y+8,12,2);R('#cf8420',x-1,y+3,2,12);R('#ffc53d',x-1,y+8,2,2)}}
const LASER=[22,48,71,99,128,152,177];
const Z=[['The basement','#7a3b32'],['The sewers','#3f5a4a'],['The lost subway','#8a6a52'],['The laser hall','#41183f'],['MIDAS’s vault','#a8681d']],ZH=100*M;
function zone(i,y,y0,y1){const base=Z[i][1];R(base,0,y0,W,y1-y0);const o=Math.floor(W/2),each=(sx,sy,f)=>{const a=Math.floor((y0-y)/sy),b=Math.ceil((y1-y)/sy);for(let r=a;r<b;r++)for(let k=Math.floor(-o/sx)-1;k<=o/sx+1;k++)f(o+k*sx,y+r*sy,k,r,h2(k+50,r+i*97))};
 if(i===0)each(16,8,(x,v,k,r,q)=>{const s=r%2?8:0;R('#5a2824',x+s,v+7,16,1);R('#5a2824',x+s+15,v,1,7);if(q>.8)R('#8f4b3c',x+s,v,15,7);if(q<.02&&r>2){R('#1a0b12',x,v-9,18,16);R('#c98b4a',x+1,v-8,16,14);R('#8f5a2c',x+1,v-2,16,2);R('#8f5a2c',x+8,v-8,2,14)}});
 if(i===1){each(24,12,(x,v,k,r,q)=>{R('#34493d',x,v+11,24,1);R('#34493d',x+(r%2?12:0),v,1,11);if(q>.88)R('#5c7f5c',x+4,v+2,8,3)});for(const p of[26,92,150]){const v=y+p;R('#1a0b12',0,v-1,W,14);R('#8aa35a',0,v,W,12);R('#c0d383',0,v+2,W,2);R('#566b38',0,v+9,W,3);for(let x=o%46-46;x<W;x+=46){R('#1a0b12',x-1,v-3,8,18);R('#a3bd6c',x,v-2,6,16)}}}
 if(i===2){each(10,10,(x,v,k,r,q)=>{R(q>.5?'#a5836a':'#96745c',x,v,9,9)});R('#e0452f',0,y+34,W,5);const v=y+76;R('#1a0b12',0,v-6,W,62);R('#3a2228',0,v-4,W,58);const a=o-104;for(let n=-2;n<3;n++){const x=a+n*112;R('#d8cbb2',x,v+6,108,36);R('#e0452f',x,v+30,108,5);R('#1a0b12',x,v+42,108,4);for(let w=0;w<5;w++){const lit=h2(w+n*9,3)>.35;R('#1a0b12',x+6+w*20,v+11,15,14);R(lit?'#ffd987':'#5b3a3f',x+7+w*20,v+12,13,12);if(lit&&h2(w,n+20)>.6){R('#1a0b12',x+11+w*20,v+17,5,7);R('#1a0b12',x+12+w*20,v+14,3,3)}}}R('#8a7a70',0,v+50,W,2)}
 if(i===3){each(32,32,(x,v,k,r,q)=>{R('#4d2049',x+1,v+1,30,30);R('#35122f',x+1,v+28,30,3);if(q>.85)R('#ff9df0',x+14,v+14,3,2)});LASER.forEach(p=>{R('#1a0b12',0,y+p-3,5,7);R('#1a0b12',W-5,y+p-3,5,7)})}
 if(i===4)each(18,8,(x,v,k,r,q)=>{const s=r%2?9:0;R('#6b3a10',x+s,v,18,8);R(q>.35?'#e79a24':'#c97f1c',x+s,v,17,7);R('#ffd84d',x+s,v,17,2);if(q>.93)R('#fff6c9',x+s+3,v+1,3,1)});
}
function sky(y){const b=[['#ffb35c',22],['#ff8a55',26],['#ee6156',30],['#b8416a',36],['#74306b',44],['#431f56',900]];let v=y;for(const[col,h]of b){R(col,0,v-h,W,h);v-=h}
 disc('#ffe08a',W*.8,y-34,14);for(let k=0;k<26;k++)R('#ffe9c2',h2(k,1)*W,y-130-h2(k,2)*120,1,1);
 for(let k=-9;k<10;k++){const w=14+h2(k+9,5)*16,h=18+h2(k+9,6)*46,x=W/2+k*24;R('#5a2350',x,y-h,w,h);for(let a=0;a<w-4;a+=5)for(let q=4;q<h-3;q+=7)if(h2(k*31+a,q)>.55)R('#ffb35c',x+2+a,y-h+q,2,3)}}
function bank(y){const x=Math.round(W/2)-38;R('#1a0b12',x-3,y-40,82,40);for(let i=0;i<11;i++)R('#1a0b12',x+i*4-3,y-41-i,82-i*8,1);R('#f3dcb0',x,y-34,76,34);for(let i=0;i<5;i++){R('#d6ad78',x+4+i*15,y-32,8,28);R('#fff1cf',x+4+i*15,y-32,4,28)}R('#cf8420',x+22,y-30,32,30);R('#2b1420',x+24,y-28,28,28);
 R('#d6ad78',x-2,y-38,80,5);for(let i=0;i<10;i++)R(i%2?'#f3dcb0':'#fff1cf',x+i*4,y-39-i,76-i*8,1);R('#cf8420',x-2,y-4,80,4);R('#ffc53d',x+35,y-46,6,5)}
function paint(now){const top=Math.round(H*anchor-cam*M);/* screen y of the street */
 if(top>0){if(top>SK)R('#431f56',0,0,W,top-SK);c.drawImage(L.sky,0,top-SK)}
 for(let i=0;i<5;i++){const y=top+i*ZH;if(y>=H||y+ZH<=0)continue;c.drawImage(L[i],0,y);
  if(i===1&&!still)for(let k=0;k<9;k++)R('#b7ff6b',h2(k,7)*W,y+38+((now/22+k*37)%50),1,3);
  if(i===3){const f=Math.floor(now/260);LASER.forEach((p,n)=>{if(still||(f+n*3)%9){R('#7d1430',5,y+p-1,W-10,3);R('#ff4d4d',5,y+p,W-10,1)}})}}
 const end=top+500*M;if(end<H){R('#3a1a26',0,end,W,H-end)}
 if(top>-20)R('#6b3a4a',0,top,W,2);
 const x=Math.round(W/2),py=Math.round(top+depth*M);
 if(end-34<H)midas(x,end-28,mood,now);
 if(depth>0){R('#1a0b12',x-13,top,26,py-top);R('#2b1420',x-11,top,22,py-top);R('#cf8420',x-1,top,1,py-top);R('#cf8420',x+1,top,1,py-top)}
 const run=dur&&now<t0+dur,j=run&&!still?Math.floor(now/50)%2:0;
 if(depth>0||run){R('#1a0b12',x-6,py,12,2);for(let i=0;i<5;i++)R((i+Math.floor(now/60))%2&&run?'#ffffff':'#aab4b8',x-6+i,py+1+i*2,12-i*2,2)}
 R('#1a0b12',x-12,py-9+j,24,10);R('#e0452f',x-11,py-8+j,22,8);R('#ff8a55',x-11,py-8+j,22,2);c.drawImage(L.coon,x-8,py-19+j);
 for(const b of bits){R(b.c,b.x,b.y+top,2,2)}
 words(top,py,now)}
const say=(s,x,y,col,px,al='left')=>{tt.font=`400 ${px*1.22*dpr}px "Jersey 15","Courier New",monospace`;tt.textAlign=al;tt.lineWidth=6*dpr;tt.lineJoin='miter';tt.strokeStyle='#1a0b12';tt.strokeText(s,x*dpr,y*dpr);tt.fillStyle=col;tt.fillText(s,x*dpr,y*dpr)};
function words(top,py,now){const key=[top,py,mark===null?'':Math.round(depth),s,depth>0].join();if(key===txt)return;txt=key;tt.clearRect(0,0,tx.width,tx.height);const w=innerWidth,sm=w<700;
 if(s==='home'&&sm)return;
 Z.forEach((z,i)=>say(z[0],14,(top+i*ZH)*S+40,'#fff1cf',sm?15:19));
 PR.forEach(p=>{const y=(top+p[0]*M)*S;if(y<-30||y>innerHeight+30)return;tt.fillStyle='#ffc53d';for(let k=0;k<(sm?5:9);k++)tt.fillRect((w-14-k*14)*dpr,y*dpr,8*dpr,3*dpr);say(p[1],w-14,y-8,depth>=p[0]?'#fff1cf':'#ffc53d',sm?16:21,'right')});
 if(mark!==null){T.slice(1).forEach((t,i)=>{const y=(top+(mark+t[1])*M)*S,l=w/2-Math.min(230,w*.4),r=w/2+Math.min(230,w*.4),col=['#8fd16a','#ffc53d','#7de3e0','#ff9df0'][i];tt.fillStyle=col;for(let k=l;k<r;k+=12)if(Math.abs(k-w/2)>60)tt.fillRect(k*dpr,y*dpr,7*dpr,3*dpr);say(t[0]+' '+t[1]+'+',r,y-7,col,sm?15:18,'right')});
  say('+'+Math.max(0,Math.round(depth-mark)),w/2-64,py*S-20,'#ffc53d',40,'right')}}
/* full speed while anything moves; ten frames a second for drips and lasers; nothing at all when the view is still */
let was=0;function loop(now){requestAnimationFrame(loop);if(document.hidden){last=now;return}
 const a=aim(),moving=t0||bits.length||Math.abs(cam-depth)>.05||Math.abs(anchor-a)>.001;
 if(!moving&&(now-was<100||(txt&&!lively())))return;
 const dt=Math.min(.05,(now-last)/1000||.016);last=was=now;
 if(t0){const k=dur?Math.min(1,(now-t0)/dur):1;depth=from+(goal-from)*(slow?k:k<.5?2*k*k:1-(2-2*k)**2/2);if(!still&&k<1&&bits.length<40&&Math.random()<(slow?.15:.7))bits.push({x:W/2-8+Math.random()*14,y:depth*M+6,vx:(Math.random()-.5)*150,vy:-90-Math.random()*110,c:Z[Math.min(4,Math.floor(depth/100))][1]});if(k>=1){t0=0;dur=0;const f=onLand;onLand=null;f&&f()}}
 bits=bits.filter(b=>(b.x+=b.vx*dt,b.y+=b.vy*dt,b.vy+=900*dt,b.vy<320));
 cam+=(depth-cam)*(1-Math.exp(-16*dt));if(Math.abs(cam-depth)<.05)cam=depth;anchor+=(a-anchor)*(still?1:1-Math.exp(-9*dt));if(Math.abs(a-anchor)<.001)anchor=a;paint(now)}
const lively=()=>{const top=H*anchor-cam*M,on=(i,n=1)=>top+i*ZH<H&&top+(i+n)*ZH>0;return !still&&(on(1)||on(3)||mood==='laugh'&&on(4))};
const aim=()=>{const sm=innerWidth<700;return s==='home'?(sm?.56:.55):s==='play'?(sm?.8:.56):mark!==null&&t0?.42:sm?.2:.23};
let slow=false;const dig=(to,ms,f,sl)=>{slow=!!sl;from=depth;goal=to;dur=still?1:ms;t0=performance.now();onLand=f};

/* ---- screens ---- */
const label=()=>(vandy?'Vandy heist #':'Heist #')+heist;
const hud=n=>`<div class="hud"><span>${n}</span><span>Depth ${Math.round(total())} m</span></div>`;
function show(x){s=x;clearInterval(timer);$('app').className=x==='rate'||x==='best'?'end':x;$('app').scrollTop=0;({home,play,end,card,rate,best})[x]()}
function home(){mood='bored';mark=null;depth=goal=0;t0=0;const done=run.length>=N;
 $('app').innerHTML=`<h1>Vaultillion</h1><p class="tag">${vandy&&sections?'Vandy edition, for the people who miss the cookie':'Creative answers drill deeper'}</p><div class="gap"></div><button id="start" class="go" ${ready?'':'disabled'}>${done?'See today’s haul':run.length?'Carry on with today’s heist':'Start today’s heist'}</button><div class="row">${sections?`<button id="sec">${vandy?'Back to the main game':'Vanderbilt student?'}</button>`:''}<button data-open="how">How to play</button></div><p class="tag small" role="status">${esc(!ready?note:done?`${label()} done. New questions at midnight Eastern`:vandy?'5 campus questions · Made by a student, not by the university':`Heist #${heist} · 5 questions · 1:30 each`)}</p>`;
 if($('sec'))$('sec').onclick=()=>{vandy=!vandy;ready=false;note='Waking MIDAS up…';run=[];after=null;draft='';history.replaceState(null,'',vandy?'?vandy':'/');home();start()};
 $('start').onclick=()=>{wake();draft='';depth=goal=cam=total();show(done?'end':'play')}}
function play(){const q=set[run.length].id;mood='awake';mark=null;depth=goal=total();
 $('app').innerHTML=`${hud('Question '+(run.length+1)+' of '+N)}<div class="box"><h2 class="ask">${esc(text(q))}</h2><p class="dim">${esc(cue(q))}</p></div><div class="gap"></div><div class="time" id="time"><div><i></i></div><b id="clock"></b></div><form id="form"><textarea id="pitch" rows="2" maxlength="200" aria-label="Your answer" placeholder="Write your answer"></textarea><button class="go" id="go">Lock it in (Enter)</button><p class="err" id="err" role="alert" hidden></p></form>`;
 const t=$('pitch');t.value=draft;t.oninput=()=>draft=t.value;t.focus({preventScroll:true});
 t.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('form').requestSubmit()}};
 $('form').onsubmit=e=>{e.preventDefault();if(!t.value.trim()){oops('Write something first.');return}send(q)};
 if(!timed){$('time').hidden=true;return}clock(q,SEC)}
const oops=m=>{$('err').textContent=m;$('err').hidden=!m};
function clock(q,sec){const until=Date.now()+sec*1000;let beep=99;const tick=()=>{left=Math.max(0,(until-Date.now())/1000);const n=Math.ceil(left);$('clock').textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0');$('time').querySelector('i').style.width=100*left/SEC+'%';$('time').classList.toggle('low',left<=10);if(n<=5&&n<beep&&n){beep=n;sfx('tick')}if(!left){clearInterval(timer);$('pitch').value.trim()?send(q):late(q)}};clearInterval(timer);tick();timer=setInterval(tick,200)}
const late=q=>send(q);
async function send(q){if(busy)return;const v=$('pitch').value.trim().slice(0,200),base=total();busy=true;clearInterval(timer);wake();oops('');$('pitch').disabled=$('go').disabled=true;$('go').textContent='Drilling… MIDAS is listening';dig(base+8,still?1:9000,null,true);sfx('dig',2.5);
 try{const r=await api('answer',{q,text:v});run.push(r);draft='';busy=false;drop(base,r)}
 catch(x){busy=false;if(s!=='play')return;dig(base,300);oops(x.message);$('pitch').disabled=$('go').disabled=false;$('go').textContent='Lock it in (Enter)';if(timed)clock(q,Math.max(20,left))}}
/* the fall: rarity lines slide past, then the find is revealed */
function drop(was,r){s='card';$('app').className='fall';$('app').innerHTML='';mark=was;mood=r.laugh?'laugh':'awake';if(r.s)sfx('dig',(650+r.s*22)/1000);dig(was+r.s,r.s?650+r.s*22:250,()=>{sfx(r.laugh?'win':r.s<=25?'no':'up');show('card')})}
function card(){const r=run.at(-1),i=tierOf(r),last=run.length>=N;depth=goal=total();mark=null;t0=0;
 $('app').innerHTML=`${hud('Question '+run.length+' of '+N)}<div class="gap"></div><div class="box card" role="status"><p class="dim">${esc(text(r.q))}</p>${r.s?`<canvas id="ic" class="${i>2?'glow':''}"></canvas>`:''}<h2 class="t${i}">${r.s?T[i][0]:r.text?'Nothing down here':'Out of time'}</h2><p class="say">“${esc(r.reply)}”</p><p class="pts t${i}">+${r.s} metres</p>${r.p?`<p class="dim">Rare ${r.p.rare}/45 · Funny ${r.p.funny}/40 · Makes sense ${r.p.sense}/15</p><p class="dim">${r.n?r.n>=400?'MIDAS has heard this one before':`MIDAS has heard “${esc(r.name)}” ${r.n<20?'a few times':r.n<100?'many times':'far too often'}`:'Nobody had thought of this before today'}</p>`:''}</div><button class="go" id="nx">${last?'See your haul':'Next question'}</button>`;
 if($('ic'))icon($('ic'),i);$('nx').onclick=()=>show(last?'end':'play');$('nx').focus({preventScroll:true})}
const MARK=['🪙','💵','🟨','💎','👑'];
function end(){const t=total(),nx=PR.find(p=>t<p[0]);mood=t>=275?'laugh':'awake';depth=goal=t;mark=null;
 $('app').innerHTML=`${hud(label())}<div class="gap"></div><div class="box card"><p class="dim">You drilled ${t} of 500 metres and stole</p><h2 class="t2 money">${prize()}</h2><p class="dim">${t>=425?'That’s the whole vault. It’s pretend, but still.':run.some(r=>r.laugh)&&t<275?'MIDAS laughed, so you leave with at least $1 billion.':nx?`${nx[0]-t} metres short of ${nx[1]}`:''}</p><p id="beat"></p><ol class="log">${run.map(r=>`<li><canvas data-i="${tierOf(r)}"></canvas><span>${esc(r.text||'No answer')}<br><small>${esc(text(r.q))}</small></span><b class="t${tierOf(r)}">+${r.s}</b></li>`).join('')}</ol></div><button class="go" id="copy">Challenge a friend</button>${told?'<p class="box dim">Thanks, your feedback went to the student who made this.</p>':`<form class="box" id="fb"><label for="ft">I’m a student and this is my project. Which score felt unfair, and what would you change?</label><textarea id="ft" rows="2" maxlength="600"></textarea><label class="ck"><input type="checkbox" id="fq"> You can quote this, without my name</label><button id="fs">Send feedback</button><p class="err" id="fe" role="alert"></p></form>`}<div class="row"><button id="rt">Rate other answers</button><button id="bs">Best answers</button><button id="hm">Front page</button></div>`;
 document.querySelectorAll('.log canvas').forEach(e=>icon(e,+e.dataset.i));
 $('copy').onclick=e=>share(`Vaultillion${vandy?' Vandy edition':''} #${heist}\n${run.map(r=>r.s?MARK[tierOf(r)]:'⬛').join('')} ${t} m\nI stole ${prize()} (pretend money)\nCan you beat it? ${location.origin}/?${vandy?'vandy&':''}from=share`,e.target);
 if($('fb'))$('fb').onsubmit=async e=>{e.preventDefault();$('fs').disabled=true;$('fe').textContent='';try{await api('feedback',{text:$('ft').value,quote:$('fq').checked});told=true;if(s==='end')show('end')}catch(x){$('fe').textContent=x.message;$('fs').disabled=false}};
 $('rt').onclick=()=>show('rate');$('bs').onclick=()=>show('best');$('hm').onclick=()=>show('home');
 const b=()=>{if(s==='end'&&after?.beat!=null)$('beat').textContent=`Deeper than ${after.beat}% of today’s ${after.players} finished heists`};
 after?b():api('after').then(d=>{after=d;b()},()=>{})}
/* players rate answers from earlier days, which moves them up or down the list and teaches MIDAS their taste */
let ri=0;async function rate(){const wrap=h=>{$('app').innerHTML=`${hud('Rate the jokes')}<div class="gap"></div>${h}<div class="row"><button id="bk">Back to my haul</button></div>`;$('bk').onclick=()=>{after=null;ri=0;show('end')}};
 if(!after){wrap('<div class="box card"><p>Fetching jokes…</p></div>');try{after=await api('after')}catch(x){wrap(`<div class="box card"><p class="err">${esc(x.message)}</p></div>`);return}if(s!=='rate')return}
 const a=after.rate[ri];if(!a){wrap(`<div class="box card"><h2 class="t2">${after.rate.length?'Thanks, that’s all of them':'Nothing to rate yet'}</h2><p class="say">${after.rate.length?'MIDAS is taking notes on your taste.':'Come back tomorrow for today’s answers.'}</p></div>`);return}
 wrap(`<div class="box card"><p class="dim">${esc(a.ask)}</p><p class="joke">“${esc(a.text)}”</p><p class="dim" id="rs" role="status">Did this one make you laugh?</p><div class="row" id="vt"><button data-v="0">Not really</button><button data-v="1">It’s good</button><button class="go" data-v="2">I laughed</button></div><button class="link" data-v="report">Report this answer</button></div>`);
 $('app').querySelector('.box').onclick=async e=>{const v=e.target.dataset?.v;if(v==null)return;$('app').querySelectorAll('[data-v]').forEach(b=>b.disabled=true);
  try{const r=await api('rate',{id:a.id,vote:v==='report'?v:+v});$('rs').innerHTML=r.reported?'Reported. Thank you.':`<span class="t${r.tier}">${r.moved>0?'Moved up to ':r.moved<0?'Dropped to ':'It stays at '}${T[r.tier][0]}</span>`;sfx(r.moved>0?'up':r.moved<0?'no':'tick')}catch(x){$('rs').textContent=x.message}
  setTimeout(()=>{ri++;if(s==='rate')rate()},1500)}}
async function best(){const draw=h=>{$('app').innerHTML=`${hud('Best answers')}<div class="gap"></div><div class="box card">${h}</div><div class="row"><button id="bk">Back to my haul</button></div>`;$('bk').onclick=()=>show('end')};
 draw('<p>Opening the hall of fame…</p>');try{after=await api('after');ri=0}catch(x){draw(`<p class="err">${esc(x.message)}</p>`);return}if(s!=='best')return;
 draw(`<h2 class="t2">Best answers so far</h2><p class="dim">From earlier days, ranked by MIDAS and by players’ votes</p><ol class="log">${after.best.map(a=>`<li><canvas data-i="${a.tier}"></canvas><span>${esc(a.text)}<br><small>${esc(a.ask)}</small></span><small>${a.votes} ${a.votes===1?'vote':'votes'}</small></li>`).join('')}</ol>`);document.querySelectorAll('.log canvas').forEach(e=>icon(e,+e.dataset.i))}
$('tiers').innerHTML=T.map((t,i)=>`<div><canvas></canvas><span class="t${i}">${t[0]}</span><span class="dim">${i===4?'90+, MIDAS laughs':t[1]+'+ metres'}</span></div>`).join('');$('tiers').querySelectorAll('canvas').forEach((e,i)=>icon(e,i));


/* ---- buttons that are always there ---- */
/* phones open their own share sheet; everywhere else the result is copied */
const share=async(t,b)=>{if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({text:t});return}catch(x){if(x.name==='AbortError')return}}copy(t,b)};
const copy=async(t,b)=>{const o=b.textContent;try{await navigator.clipboard.writeText(t);b.textContent='Copied'}catch{b.textContent='Copy blocked'}setTimeout(()=>b.textContent=o,1600)};
document.addEventListener('click',e=>{const d=e.target.dataset;if(d?.open)$(d.open).showModal();if(d&&'close' in d)e.target.closest('dialog').close()});
const sndText=()=>{$('snd').innerHTML=`<svg width="24" height="24" viewBox="0 0 12 12" fill="#fff1cf"><path d="M1 4h2v4H1zM3 3h2v6H3zM5 1h1v10H5z"/>${sound?'<path d="M8 4h1v4H8zM10 2h1v8h-1z"/>':'<path d="M8 4h1v1H8zM10 4h1v1h-1zM9 5h1v2H9zM8 7h1v1H8zM10 7h1v1h-1z"/>'}</svg>`;$('snd').setAttribute('aria-pressed',sound)};sndText();
$('snd').onclick=()=>{sound=!sound;try{localStorage.setItem('sound',sound?'on':'off')}catch{}sndText();if(sound){wake();sfx('win')}};
try{timed=localStorage.getItem('timer')!=='off'}catch{}const tmText=()=>$('tm').textContent='Timer: '+(timed?'on':'off');tmText();
$('tm').onclick=()=>{timed=!timed;try{localStorage.setItem('timer',timed?'on':'off')}catch{}tmText()};


size();home();requestAnimationFrame(loop);document.fonts?.ready.then(()=>txt='');document.fonts?.load?.('22px "Jersey 15"').then(()=>txt='',()=>{});
/* inside another site's page, some browsers block the cookie that holds a run, so offer the game on its own */
const outside=()=>{$('app').innerHTML='<h1>Vaultillion</h1><p class="tag">Creative answers drill deeper</p><div class="gap"></div><a class="out" href="/?from=itch.io" target="_blank" rel="noopener">Play in a new tab</a>'};
const start=async()=>{const v=vandy;try{let d=await api('today?from='+encodeURIComponent(camefrom));if(self!==top&&!d.known){d=await api('today');if(!d.known){outside();return}}if(v!==vandy)return;sections=!!d.sections;if(!sections)vandy=false;set=d.questions;heist=d.heist;run=d.run;ready=true}catch(x){if(v!==vandy)return;note=x.message;setTimeout(()=>v===vandy&&!ready&&start(),8000)}if(s==='home')home()};start();
}
