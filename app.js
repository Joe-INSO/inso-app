'use strict';
const $=i=>document.getElementById(i),el=(t,o={},...k)=>{const e=Object.assign(document.createElement(t),o);e.append(...k.filter(Boolean));return e};
let toastT;const toast=t=>{$('toast').textContent=t;$('toast').classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('on'),4000)};

/* ---------- key: kept in this browser as a CryptoKey that cannot be read out ---------- */
const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('inso-orders',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function store(mode,fn){const d=await db();try{return await new Promise((ok,no)=>{const t=d.transaction('k',mode),q=fn(t.objectStore('k'));t.oncomplete=()=>ok(q.result);t.onerror=()=>no(t.error)})}finally{d.close()}}
let keys=null;
async function makeKeys(code){
 const U=s=>new TextEncoder().encode(s),b=await crypto.subtle.importKey('raw',U(code),'PBKDF2',false,['deriveBits']);
 const r=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:U('inso-orders-v1'),iterations:100000},b,512));
 const k={e:await crypto.subtle.importKey('raw',r.slice(0,32),'AES-CBC',false,['decrypt']),m:await crypto.subtle.importKey('raw',r.slice(32),{name:'HMAC',hash:'SHA-256'},false,['verify'])};r.fill(0);return k}
async function unlock(name,k=keys){
 const r=await fetch(name);if(!r.ok)throw Error('net');const a=new Uint8Array(await r.arrayBuffer()),n=a.length-32;
 if(n<32||!await crypto.subtle.verify('HMAC',k.m,a.slice(n),a.slice(0,n)))throw Error('key');
 return crypto.subtle.decrypt({name:'AES-CBC',iv:a.slice(0,16)},k.e,a.slice(16,n))}

/* ---------- 3D: one hidden WebGL picture, copied to every canvas ---------- */
const glc=document.createElement('canvas'),gl=glc.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true});let P;
if(gl){const sh=(t,s)=>{const h=gl.createShader(t);gl.shaderSource(h,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(h);return h};
 P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,'uniform mat4 cam;uniform vec3 mv;in vec3 p,n;out vec3 w,v;void main(){w=p+mv;v=n;gl_Position=cam*vec4(w,1.);}'));
 gl.attachShader(P,sh(gl.FRAGMENT_SHADER,`in vec3 w,v;out vec4 o;uniform vec3 col,eye,R,U;void main(){vec3 n=normalize(v),e=normalize(eye-w);if(!gl_FrontFacing)n=-n;
 vec3 l=normalize(-.5*R+.75*U+.75*e),b=normalize(.9*R+.1*U+.2*e);float d=max(dot(n,l),0.);vec3 c=pow(col,vec3(2.2));
 vec3 r=c*(mix(vec3(.2,.16,.14),vec3(.5,.49,.5),n.z*.5+.5)+d*vec3(.95,.9,.84)+max(dot(n,b),0.)*vec3(.28,.2,.14));
 r+=pow(max(dot(n,normalize(l+e)),0.),40.)*.14+pow(1.-max(dot(n,e),0.),3.)*vec3(.12,.09,.07);o=vec4(pow(r,vec3(1./2.2)),1.);}`));
 gl.bindAttribLocation(P,0,'p');gl.bindAttribLocation(P,1,'n');gl.linkProgram(P);P.u={};for(const n of ['cam','mv','col','eye','R','U'])P.u[n]=gl.getUniformLocation(P,n)}
function readModel(ab,lift){
 const n=new DataView(ab).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(ab,4,n))),v0=4+n,i0=v0+h.vbytes,parts=[];
 for(const p of h.parts){if(!p.m)continue;const q=new Int16Array(ab,v0+p.o*2,p.n*3),V=Float32Array.from(q,x=>x*h.step),I=new Uint32Array(ab,i0+p.i*4,p.m),N=new Float32Array(V.length),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
  for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ux=V[b]-V[a],uy=V[b+1]-V[a+1],uz=V[b+2]-V[a+2],vx=V[c]-V[a],vy=V[c+1]-V[a+1],vz=V[c+2]-V[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const k of [a,b,c]){N[k]+=x;N[k+1]+=y;N[k+2]+=z}}
  for(let i=0;i<V.length;i++){const a=i%3;if(V[i]<lo[a])lo[a]=V[i];if(V[i]>hi[a])hi[a]=V[i]}
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);[V,N].forEach((d,k)=>{gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,3,gl.FLOAT,false,0,0)});
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);
  parts.push({vao,m:p.m,g:p.g,col:[1,3,5].map(i=>parseInt(p.c.slice(i,i+2),16)/255),lo,hi})}
 return{parts,lift:lift||[],tris:h.tris}}
/* sets on the first plate: the number the owner chose, standing where the print file puts them */
const sheet=o=>{const s=sets?.o[o.k];return o.spots?{at:o.spots,n:s?.p?.length&&s.s==='ok'?s.p[0].c:1}:null};
let bed;function bedOf(){if(!bed){const V=new Float32Array([0,0,-.15,256,0,-.15,256,256,-.15,0,256,-.15]),vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,V,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.disableVertexAttribArray(1);bed=vao}return bed}
function place(m,plate,sh){ // where each half goes
 const gs=[...new Set(m.parts.map(p=>p.g))].sort(),wide=Math.max(...m.parts.map(p=>p.hi[0]-p.lo[0])),mv={};
 gs.forEach((g,i)=>mv[g]=plate?[(i-(gs.length-1)/2)*(wide+7),0,0]:[0,0,m.lift[g]||0]);
 if(plate&&sh){const at=[];for(let i=0;i<sh.n*gs.length;i++){const s=sh.at[i];(at[i%gs.length]??=[]).push([s[0],s[1],0])}const all={};gs.forEach((g,i)=>all[g]=at[i]);return{all,mid:[128,128,8],R:150}}
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of m.parts)for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],p.lo[a]+mv[p.g][a]);hi[a]=Math.max(hi[a],p.hi[a]+mv[p.g][a])}
 return{mv,mid:lo.map((x,a)=>(x+hi[a])/2),R:Math.hypot(...lo.map((x,a)=>hi[a]-x))/2}}
class View{
 constructor(cv,full){this.cv=cv;this.full=full;this.yaw=Math.PI-.45;this.pitch=.22;this.zoom=1;this.spin=!matchMedia('(prefers-reduced-motion:reduce)').matches;this.dirty=true;this.plate=false;
  const H=new Map();let gap=0;
  cv.onpointerdown=e=>{H.set(e.pointerId,[e.clientX,e.clientY]);gap=0;this.spin=false;try{cv.setPointerCapture(e.pointerId)}catch(x){}};
  cv.onpointermove=e=>{const o=H.get(e.pointerId);if(!o)return;H.set(e.pointerId,[e.clientX,e.clientY]);
   if(H.size>1){const [a,b]=[...H.values()],g=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)this.scale(gap/g);gap=g}else this.turn(-(e.clientX-o[0])*.009,(e.clientY-o[1])*.008)};
  cv.onpointerup=cv.onpointercancel=e=>{H.delete(e.pointerId);gap=0};
  if(full)cv.addEventListener('wheel',e=>{e.preventDefault();this.scale(Math.exp(e.deltaY*.0012))},{passive:false})}
 turn(a,b){this.yaw+=a;this.pitch=Math.min(1.5,Math.max(-1.2,this.pitch+b));this.dirty=true}
 scale(k){this.zoom=Math.min(2.5,Math.max(.25,this.zoom*k));this.dirty=true}
 tick(dt){const c=this.cv,q=Math.min(2,devicePixelRatio||1),w=Math.round(c.clientWidth*q),h=Math.round(c.clientHeight*q);if(!w||!h||!this.model)return;
  if(c.width!==w||c.height!==h){c.width=w;c.height=h;this.dirty=true}if(this.spin){this.yaw+=dt*.0004;this.dirty=true}
  if(this.dirty){this.dirty=false;this.draw(w,h)}}
 draw(w,h){
  if(glc.width!==w||glc.height!==h){glc.width=w;glc.height=h}
  const s=place(this.model,this.plate,this.sheet),cp=Math.cos(this.pitch),z=[Math.sin(this.yaw)*cp,-Math.cos(this.yaw)*cp,Math.sin(this.pitch)],x=[Math.cos(this.yaw),Math.sin(this.yaw),0],y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];
  const asp=w/h,fov=.3,half=Math.min(fov,Math.atan(Math.tan(fov)*asp)),D=s.R/Math.sin(half)*(this.plate?1.02:this.full?.86:.76)*this.zoom,e=s.mid.map((m,i)=>m+z[i]*D),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const f=1/Math.tan(fov),near=Math.max(.5,D-s.R*1.3),far=D+s.R*1.3,A=(far+near)/(near-far),B=2*far*near/(near-far),V=[x,y,z].map(a=>[...a,-dot(a,e)]),m=[];for(let c=0;c<4;c++)m.push(V[0][c]*f/asp,V[1][c]*f,V[2][c]*A+(c===3?B:0),-V[2][c]);
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.useProgram(P);const u=P.u;gl.uniformMatrix4fv(u.cam,false,m);gl.uniform3f(u.eye,...e);gl.uniform3f(u.R,...x);gl.uniform3f(u.U,...y);
  if(s.all){gl.uniform3f(u.mv,0,0,0);gl.uniform3f(u.col,.42,.38,.36);gl.bindVertexArray(bedOf());gl.vertexAttrib3f(1,0,0,1);gl.drawArrays(gl.TRIANGLE_FAN,0,4)}
  for(const p of this.model.parts){gl.uniform3f(u.col,...p.col);gl.bindVertexArray(p.vao);for(const v of s.all?s.all[p.g]:[s.mv[p.g]]){gl.uniform3f(u.mv,...v);gl.drawElements(gl.TRIANGLES,p.m,gl.UNSIGNED_INT,0)}}
  const g=this.cv.getContext('2d');g.clearRect(0,0,w,h);g.drawImage(glc,0,0)}}
let views=[],big=null,last=0;
(function loop(now){requestAnimationFrame(loop);const dt=Math.min(50,now-last||0);last=now;if($('big').open)big&&big.tick(dt);else for(const v of views)v.tick(dt)})(0);

/* ---------- list ---------- */
const count=a=>new Set(a.map(o=>o.c)).size,day=d=>d?d.slice(5).replace('-','/').replace(/^0/,''):'還沒定';
let shown='',seen=null,news=new Set();
/* new orders: ids are scrambled, so what is kept on the device names nobody */
async function findNew(O){
 if(!seen){const ids=O.map(o=>o.id).filter(Boolean);try{seen=await store('readonly',s=>s.get('seen'));if(!seen&&ids.length){seen=ids;await store('readwrite',s=>s.put(seen,'seen'))}}catch(e){seen=ids}}
 news=new Set(O.filter(o=>o.id&&seen&&!seen.includes(o.id)&&o.g!=='已完成').map(o=>o.id));badge()}
function badge(){const n=news.size,b=$('fresh');if(b){b.hidden=!n;b.textContent=n+' 筆新訂單'}const q=n?navigator.setAppBadge?.(n):navigator.clearAppBadge?.();q?.catch?.(()=>{})}
function mark(card,o){if(!news.has(o.id))return card;const d=el('button',{className:'dot',title:'新訂單'});d.setAttribute('aria-label','新訂單，按一下就當作看過');card.classList.add('new');card.append(d);
 card.addEventListener('click',()=>{if(!news.delete(o.id))return;d.remove();card.classList.remove('new');seen=[...seen,o.id];badge();store('readwrite',s=>s.put(seen,'seen')).catch(()=>{})});return card}
const say=o=>o.chat&&el('button',{className:'say',textContent:'LINE 對話',onclick:()=>openTalk(o)});
function paint(data){
 const O=data.orders,isDone=o=>o.g==='已完成',ready=O.filter(o=>!isDone(o)&&o.model),make=O.filter(o=>!isDone(o)&&!o.model),done=O.filter(isDone),M=$('main');M.textContent='';views=[];setBox.clear();
 $('when').textContent='更新：'+new Date(data.at).toLocaleString('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
 const live=[...ready,...make];M.append(el('p',{className:'all'},'現在有 ',el('b',{textContent:count(live)+' 位客戶'}),'：'+[...new Set(live.map(o=>o.c))].join('、')),el('button',{id:'fresh',hidden:true,onclick:()=>document.querySelector('.card.new')?.scrollIntoView({block:'center',behavior:'smooth'})}));
 const A=el('section',{},el('h2',{},'訂製好，要印的',el('span',{textContent:ready.length})));if(!ready.length)A.append(el('p',{className:'none',textContent:'目前沒有要印的。'}));
 for(const o of ready){
  const cv=el('canvas',{tabIndex:0}),hint=el('span',{textContent:'正在打開圖檔…'}),v=new View(cv);cv.setAttribute('role','img');cv.setAttribute('aria-label',o.i+' 3D 圖檔');views.push(v);
  cv.onkeydown=e=>{const d={ArrowLeft:-.15,ArrowRight:.15}[e.key];if(d){e.preventDefault();v.spin=false;v.turn(d,0)}};
  const slots=el('div',{className:'slots'});for(const x of o.slots||[]){const i=el('i');i.style.background=x[2];x.gram=el('span');slots.append(el('div',{},i,el('span',{},el('b',{textContent:x[0]}),x[1],x.gram)))}
  const see=el('button',{className:'main',textContent:'打開 3D 圖檔',disabled:true});
  see.onclick=()=>enlarge(o,v.model);
  A.append(mark(el('article',{className:'card'},el('div',{className:'stage'},cv,hint),el('div',{className:'body'},
   el('div',{},el('div',{className:'who',textContent:o.c}),el('div',{textContent:[o.i,o.n,o.size].filter(Boolean).join('，')}),el('div',{className:'what',textContent:'交貨：'+day(o.d)+(o.m?'，價格：'+o.m:'')}),o.stage=el('div',{className:'what',textContent:'進度：'+o.g})),slots,setsFor(o),el('div',{className:'go'},see,say(o)))),o));
  if(!gl){hint.textContent='這台裝置不能顯示 3D';continue}
  unlock(o.model).then(ab=>{v.model=readModel(ab,o.lift);v.dirty=true;hint.textContent=matchMedia('(pointer:coarse)').matches?'用手指轉轉看':'用滑鼠拖著轉';see.disabled=false;cv.dataset.tris=v.model.tris}).catch(()=>{hint.textContent='圖檔打不開，連上網路後再試一次'})}
 const B=el('section',{},el('h2',{},'還在訂製模型',el('span',{textContent:make.length})));if(!make.length)B.append(el('p',{className:'none',textContent:'目前沒有在訂製的。'}));
 for(const o of make)B.append(mark(el('article',{className:'card row'},o.pic?el('img',{src:o.pic,alt:o.i+'草稿'}):el('span'),el('div',{},el('b',{textContent:o.c}),el('div',{textContent:[o.i,o.n].filter(Boolean).join('，')}),o.w&&el('span',{className:'wait',textContent:o.w==='老闆'?'等你處理':'等客戶回覆'}),el('p',{textContent:o.x}),say(o))),o));
 M.append(A,B);if(done.length)M.append(el('p',{className:'done',textContent:'已完成：'+done.map(o=>o.i).join('、')}));badge()}
function enlarge(o,model){if(!big)big=new View($('bcv'),true);big.model=model;big.sheet=sheet(o);big.info=[o.c,o.size].filter(Boolean).join('，');big.yaw=Math.PI-.45;big.pitch=.22;big.zoom=1;big.spin=false;mode(false);$('bname').textContent=o.i;$('big').showModal()}
const mode=p=>{big.plate=p;big.pitch=p?.95:.22;big.yaw=p?0:Math.PI-.45;big.zoom=1;$('bsub').textContent=p&&big.sheet?'一盤 '+big.sheet.n+' 組':big.info;big.dirty=true;$('whole').setAttribute('aria-pressed',!p);$('plate').setAttribute('aria-pressed',p)};
$('whole').onclick=()=>mode(false);$('plate').onclick=()=>mode(true);$('bx').onclick=()=>$('big').close();
function keep(d,name){const u=URL.createObjectURL(d),a=el('a',{href:u,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
async function save(o,b,k,x){const was=b.textContent;b.disabled=true;b.textContent='準備中…';
 try{let d=new Blob([await unlock(o[k])]);if(k==='stl')d=await new Response(d.stream().pipeThrough(new DecompressionStream('gzip'))).blob();
  keep(new Blob([d],{type:k==='stl'?'model/stl':'model/3mf'}),o.i+x);toast(x.toUpperCase()+' 圖檔存好了')}
 catch(e){toast('拿不到檔案，連上網路後再試一次')}b.disabled=false;b.textContent=was}

/* ---------- open, lock, refresh ---------- */
const show=on=>{$('top').hidden=$('main').hidden=!on;$('gate').hidden=on};
async function refresh(k=keys){const d=JSON.parse(new TextDecoder().decode(await unlock('d.bin',k))),same=JSON.stringify(d.orders);if(same!==shown||$('main').hidden){shown=same;await findNew(d.orders);paint(d)}await chatKeys(d.chat).then(loadSets).catch(()=>{});bellLook().catch(()=>{});navigator.serviceWorker?.controller?.postMessage({keep:d.orders.flatMap(o=>[o.model,o.m3,o.stl]).filter(Boolean)});return d}
async function enter(code){code=code.toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==20){$('oops').textContent='鑰匙是 20 個字，再看一次。';return}
 $('open').disabled=true;$('oops').textContent='正在打開…';
 try{const k=await makeKeys(code);await unlock('d.bin',k);keys=k;await refresh();await store('readwrite',s=>s.put(k,'k'));$('code').value='';$('oops').textContent='';show(true)}
 catch(e){$('oops').textContent=e.message==='key'?'鑰匙不對，再看一次。':'連不上，檢查網路後再試一次。'}$('open').disabled=false}
$('open').onclick=()=>enter($('code').value);$('code').onkeydown=e=>{if(e.key==='Enter')enter(e.target.value)};
$('lock').onclick=async()=>{show(false);await Promise.race([Promise.all([bellOff(),forget().catch(()=>{})]),new Promise(r=>setTimeout(r,3000))]);await store('readwrite',s=>s.delete('k'));keys=null;shown='';sets=null;setAsk={};setPick={};setBox.clear();clearTimeout(setT);setRun++;news.clear();badge();views=[];$('main').textContent='';for(const x of ['big','talk'])if($(x).open)$(x).close();line=null;show(false)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&keys)refresh().catch(()=>{})});setInterval(()=>{if(!document.hidden&&keys)refresh().catch(()=>{})},120000);
initTalk();initPrint();
let ask;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;$('install').hidden=false});$('install').onclick=async()=>{ask.prompt();await ask.userChoice;$('install').hidden=true};addEventListener('appinstalled',()=>$('install').hidden=true);
(async()=>{if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
 const h=location.hash.slice(1);if(h){history.replaceState(null,'',location.pathname);show(false);return enter(h)}
 try{keys=await store('readonly',s=>s.get('k'))}catch(e){}
 if(!keys)return show(false);
 try{await refresh();show(true)}catch(e){show(false);$('oops').textContent=e.message==='key'?'鑰匙換過了，請輸入新的。':'連不上，檢查網路後再打開一次。'}})();
