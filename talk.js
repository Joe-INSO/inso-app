'use strict';
/* LINE conversation: goes through the owner's own database, locked on both ends. Uses $, el and toast from app.js. */
let line=null,talk=null;
async function chatKeys(c){if(!c||line?.id===c.k)return;const raw=await crypto.subtle.importKey('raw',Uint8Array.from(atob(c.k),x=>x.charCodeAt(0)),{name:'HMAC',hash:'SHA-256'},false,['sign']),part=async n=>new Uint8Array(await crypto.subtle.sign('HMAC',raw,new TextEncoder().encode(n)));
 line={id:c.k,p:c.p,e:await crypto.subtle.importKey('raw',await part('enc'),'AES-CBC',false,['encrypt','decrypt']),m:await crypto.subtle.importKey('raw',await part('mac'),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']),
  root:c.u+'/r/'+[...(await part('path')).slice(0,24)].map(b=>b.toString(16).padStart(2,'0')).join('')+'/'}}
const pipe=async(d,T)=>new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new T('gzip'))).arrayBuffer());
async function seal(o){const iv=crypto.getRandomValues(new Uint8Array(16)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-CBC',iv},line.e,await pipe(new TextEncoder().encode(JSON.stringify(o)),CompressionStream))),a=new Uint8Array(16+c.length);a.set(iv);a.set(c,16);
 const t=new Uint8Array(await crypto.subtle.sign('HMAC',line.m,a));let s='';for(const b of [a,t])for(const x of b)s+=String.fromCharCode(x);return btoa(s)}
async function unseal(s){const a=Uint8Array.from(atob(s),x=>x.charCodeAt(0)),n=a.length-32;if(n<32||!await crypto.subtle.verify('HMAC',line.m,a.slice(n),a.slice(0,n)))throw Error('key');
 return JSON.parse(new TextDecoder().decode(await pipe(await crypto.subtle.decrypt({name:'AES-CBC',iv:a.slice(0,16)},line.e,a.slice(16,n)),DecompressionStream)))}
const newId=()=>Date.now().toString(36)+[...crypto.getRandomValues(new Uint8Array(8))].map(b=>b.toString(16).padStart(2,'0')).join('');
async function tellPc(k,c,x,i=newId(),keepalive=false){const u=line.root+'in/'+i+'.json?print=silent',r=await fetch(u,{method:'PUT',keepalive,referrerPolicy:'no-referrer',body:JSON.stringify(await seal({d:'app',t:Date.now(),i,k,c,x}))});if(!r.ok)throw Error('net')}
const WHY={wait:'正在打開 LINE…',login:'店裡電腦的 LINE 要重新登入',nochat:'這位客戶還沒接上 LINE',other:'LINE 換到別的畫面了，正在重新打開…',closed:'LINE 關掉了，正在重新打開…'};
const off=(s,t)=>{s.live=s.ready=false;$('tstate').textContent=t;sendable()};
function openTalk(o){if(!line)return toast('對話還沒準備好，連上網路後再試');const s=talk={c:o.c,ids:[],out:[],m:[],live:false,ready:false};$('tname').textContent=o.c;$('tlist').textContent='';$('ttext').value='';$('tstate').textContent='正在連到店裡的電腦…';sendable();$('talk').showModal();tuneIn(s);knock(s)}
function tuneIn(s){s.es?.close();const e=s.es=new EventSource(line.root+'pc.json');let q=Promise.resolve();
 e.addEventListener('put',v=>{q=q.then(async()=>{const d=JSON.parse(v.data);if(talk!==s||s.es!==e||d.path!=='/'||typeof d.data!=='string')return;const p=await unseal(d.data);if(p.d==='pc'&&talk===s)hear(s,p)}).catch(()=>{})})}
/* says "still looking" once a minute; without it the computer closes the conversation by itself */
async function knock(s){clearTimeout(s.beat);clearTimeout(s.wait);if(talk!==s||document.hidden)return;s.beat=setTimeout(()=>knock(s),60000);
 const i=newId();s.ids.push(i);s.ids=s.ids.slice(-6);s.wait=setTimeout(()=>{if(talk===s)off(s,'店裡的電腦沒有回應，確認它開著')},15000);
 try{await tellPc('open',s.c,'',i)}catch(e){if(talk===s)off(s,'連不上，檢查網路')}}
function hear(s,p){if(p.c!==s.c){if(s.live&&p.t>s.t){clearTimeout(s.beat);clearTimeout(s.wait);off(s,'另一台裝置正在看別位客戶')}return}
 if(!p.o.some(i=>s.ids.includes(i))||p.t<(s.t||0))return;if(p.o.includes(s.ids[s.ids.length-1]))clearTimeout(s.wait);
 s.live=true;s.t=p.t;s.ready=p.s==='ready';$('tstate').textContent=s.ready?'LINE 已接上':WHY[p.s==='wait'?'wait':p.w]||'LINE 現在打不開，等一下會再試';
 if(p.s==='fail'&&p.w!=='nochat'){clearTimeout(s.beat);s.beat=setTimeout(()=>knock(s),['other','closed'].includes(p.w)?1000:15000)}
 for(const o of s.out){const a=p.a[o.i];if(a&&(o.s==='wait'||o.s==='unsure'&&a==='ok')){clearTimeout(o.w);o.s=a;if(a==='no'&&!$('ttext').value)$('ttext').value=o.x}}
 s.out=s.out.filter(o=>o.s!=='ok');if(p.m.length||s.ready)s.m=p.m;drawTalk(s);sendable()}
const LINK=/(https?:\/\/[^\s，。）」]+)/,NAME={ai:'AI 回覆',auto:'自動回覆',me:'店家'},SENT={wait:'傳送中…',no:'沒傳出去',unsure:'不確定有沒有傳到，請到 LINE 看一下'};
function drawTalk(s){const L=$('tlist'),end=L.scrollHeight-L.scrollTop-L.clientHeight<80||!L.childElementCount,text=x=>x.split(LINK).map((p,i)=>i%2?el('a',{href:p,target:'_blank',rel:'noopener noreferrer',textContent:p}):p);
 L.replaceChildren(...s.m.map(m=>m.k==='day'||m.k==='note'?el('p',{className:'tday',textContent:m.x}):el('div',{className:'tm '+m.k},NAME[m.k]&&el('small',{textContent:NAME[m.k]}),el('div',{className:'tb'},...text(m.x)),el('small',{textContent:[m.h,m.r&&m.k!=='you'?'已讀':''].filter(Boolean).join(' ')}))),
  ...s.out.map(o=>el('div',{className:'tm me'+(o.s==='wait'?'':' bad')},el('small',{textContent:NAME.me}),el('div',{className:'tb'},o.x),el('small',{textContent:SENT[o.s]}))));
 if(end)L.scrollTop=L.scrollHeight}
function sendable(){const t=$('ttext');$('tsend').disabled=!talk?.ready||!t.value.trim()||talk.out.some(o=>o.s==='wait');t.style.height='auto';t.style.height=Math.min(140,t.scrollHeight+2)+'px'}
async function sendTalk(){const s=talk,x=$('ttext').value.trim();if($('tsend').disabled||!s?.ready||!x)return;const o={i:newId(),x,s:'wait'},lost=()=>{if(o.s!=='wait')return;clearTimeout(o.w);o.s='unsure';if(talk===s){drawTalk(s);sendable()}};
 s.out=s.out.filter(q=>q.s==='unsure');s.out.push(o);$('ttext').value='';$('tlist').scrollTop=1e9;drawTalk(s);sendable();o.w=setTimeout(lost,40000);try{await tellPc('send',s.c,x,o.i)}catch(e){lost()}}
function initTalk(){
 $('ttext').oninput=sendable;$('tsend').onclick=sendTalk;$('tx').onclick=()=>$('talk').close();
 $('ttext').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.isComposing){e.preventDefault();sendTalk()}};
 $('talk').addEventListener('close',()=>{const s=talk;talk=null;if(!s)return;s.es?.close();clearTimeout(s.beat);clearTimeout(s.wait);for(const o of s.out)clearTimeout(o.w);$('tlist').textContent='';$('ttext').value='';if(line)tellPc('close',s.c,'',undefined,true).catch(()=>{})});
 document.addEventListener('visibilitychange',()=>{const s=talk;if(!s)return;if(document.hidden){s.es?.close();clearTimeout(s.beat);clearTimeout(s.wait)}else{tuneIn(s);knock(s)}})}
