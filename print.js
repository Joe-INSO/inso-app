'use strict';
/* "Start printing": shows the plate, asks, and sends one signed request to the shop computer. Only a device allowed once on that computer can sign. Uses $, el, toast, store from app.js, line, seal, newId from talk.js, sets, loadSets, getPart from sets.js. */
let me=null,ticket=null,sent={};/* ticket = open question, sent = pressed here, no answer from the computer yet */
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))),hex=a=>[...a].map(b=>b.toString(16).padStart(2,'0')).join('');
/* the key of this device: made here, cannot be read out, gone after "lock" */
async function who(make){if(me)return me;let k=await store('readonly',s=>s.get('pk'));if(!k){if(!make)return null;k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);await store('readwrite',s=>s.put(k,'pk'))}
 const raw=await crypto.subtle.exportKey('raw',k.publicKey),h=new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),n=String(new DataView(h.buffer).getUint32(8)&0x7fffffff).padStart(10,'0').slice(4);
 return me={k,pub:b64(raw),id:hex(h.slice(0,8)),code:n.slice(0,3)+' '+n.slice(3)}}
async function forget(){me=null;ticket=null;sent={};if($('print').open)$('print').close();await store('readwrite',s=>s.delete('pk'))}
async function tellPrint(k,c,x,i){const t=Date.now();if(k!=='may'){const d=await who(),p=JSON.stringify({a:k,i,k:c,t:String(t),...x});x={p,d:d.id,s:b64(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},d.k.privateKey,new TextEncoder().encode('inso-print\n'+p)))}}
 const r=await fetch(line.root+'in/'+i+'.json?print=silent',{method:'PUT',referrerPolicy:'no-referrer',body:JSON.stringify(await seal({d:'app',t,i,k,c,x:JSON.stringify(x)}))});if(!r.ok)throw Error('net')}
const prints=()=>sets?.pr,RUN=['idle','check','sent'],allowed=()=>!!me&&!!prints()?.dev.includes(me.id);
const printBusy=()=>!!prints()&&(Object.values(prints().o).some(x=>RUN.includes(x.s))||Object.keys(sent).length>0||!!ticket&&prints().ask.s==='wait');
const clock=s=>{const m=Math.round(s/60),h=Math.floor(m/60);return(h?h+' 小時 ':'')+(m%60?m%60+' 分':'')||'1 分'};
function printState(o){const p=prints()?.o[o.k],w=sent[o.k];if(w&&p?.i===w.i)delete sent[o.k];else if(w){const late=Date.now()-w.t;if(late>150000){delete sent[o.k];toast('店裡的電腦沒有回應，這次沒有送出')}else return{s:'mine',x:late>20000?'店裡的電腦還沒有回應…':'正在告訴店裡的電腦…'}}
 if(!p||['no','done','unsure'].includes(p.s)&&Date.now()-p.t>864e5)return null;
 return{s:p.s,i:p.i,x:{idle:'有人在用電腦，等電腦空閒再送',check:'正在檢查印表機和材料…',sent:'正在送到印表機…',ok:'列印中',done:'印好了',no:(p.w.includes('沒有送出')?'':'沒有送出。')+p.w,unsure:'不確定有沒有開始印。'+(p.w||'到印表機前看一下')}[p.s]}}
/* part of the order card: key per print file, and what happened */
function printFor(o){const box=el('div',{className:'run'});let was='';
 return{box,draw(s){const st=printState(o),go=prints()&&s?.s==='ok'?s.p.filter(p=>p.v):[],j=JSON.stringify([st,go.map(p=>p.v.sha),printBusy()]);if(o.stage)o.stage.textContent='進度：'+(st?.s==='ok'?'列印中':o.g);if(j===was)return;was=j;box.replaceChildren();
  if(st){const l=el('p',{className:'st '+st.s,textContent:st.x});l.setAttribute('role','status');box.append(l);if(st.s==='idle'){const c=el('button',{textContent:'取消，不要印'});c.onclick=async()=>{c.disabled=true;try{if(!await who())throw 0;await tellPrint('unprint',o.k,{stop:st.i},newId());loadSets()}catch(e){toast('沒有取消成功，再按一次');c.disabled=false}};if(allowed())box.append(c)}}
  if(!(st&&[...RUN,'mine'].includes(st.s)))for(const p of go){const b=el('button',{className:'main',textContent:'開始列印'+(s.p.length>1||p.x>1?'（'+p.c+' 組）':''),disabled:printBusy()});b.onclick=()=>ask1(o,p);box.append(b)}}}}
function ask1(o,p){const v=p.v,T=ticket={o,p},row=(a,b)=>el('div',{},el('span',{textContent:a}),el('b',{textContent:b})),pic=$('ppic'),g=Object.values(v.g).reduce((a,b)=>a+b,0);
 $('pname').textContent=o.i;$('psub').textContent=p.c+' 組，一盤';pic.hidden=true;$('pwait').hidden=false;$('pwait').textContent='正在拿盤面圖片…';
 $('pfacts').replaceChildren(row('列印時間',clock(v.sec)),row('材料',Math.round(g)+' 克'),row('層高',v.lh+' mm'),row('填充',v.inf));
 $('pslots').replaceChildren(...(o.slots||[]).filter(x=>v.g[x[3]]!=null).map(x=>{const i=el('i');i.style.background=x[2];return el('div',{},i,el('span',{},el('b',{textContent:x[0]}),x[1],el('span',{textContent:'約 '+Math.max(1,Math.round(v.g[x[3]]))+' 克'})))}));
 $('pbed').checked=false;$('print').showModal();$('pbody').scrollTop=0;foot();who().then(foot,()=>{});
 getPart(v).then(a=>{if(ticket!==T)return;const u=new Uint8Array(a);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));pic.src='data:image/png;base64,'+btoa(s);pic.hidden=false;$('pwait').hidden=true;T.seen=true;foot()}).catch(()=>{if(ticket===T)$('pwait').textContent='圖片拿不到，關掉再開一次'})}
/* bottom of the question: either "allow this device first" or "bed is empty" and the key */
function foot(){if(!ticket||!prints())return;const ok=allowed(),q=prints().ask,mine=me&&q.i===me.id,wait=mine&&q.s==='wait'||ticket.may&&Date.now()-ticket.may<20000;$('pmay').hidden=ok;$('pgo').hidden=!ok;
 if(!ok){$('pcode').hidden=!wait;if(wait)$('pcode').textContent=me.code;$('pask').hidden=!!wait;$('pnote').textContent=wait?'到店裡的電腦，號碼一樣就按「允許」':mine&&q.s==='no'?'電腦上沒有按「允許」，所以這台還不能列印。':'這台裝置還不能列印。要先到店裡的電腦按一次「允許」，以後就不用了。'}
 $('pyes').disabled=!$('pbed').checked||!ticket.seen||printBusy()}
function initPrint(){const d=$('print');$('px').onclick=$('pno').onclick=()=>d.close();d.addEventListener('close',()=>{ticket=null;$('ppic').removeAttribute('src')});$('pbed').onchange=foot;
 $('pask').onclick=async()=>{const T=ticket;try{await who(true);T.may=Date.now();foot();await tellPrint('may','',{pub:me.pub,on:matchMedia('(pointer:coarse)').matches?'phone':'pc'},newId());loadSets();setTimeout(loadSets,2500);setTimeout(()=>{if(ticket===T&&!allowed()&&prints().ask.i!==me.id)toast('店裡的電腦沒有回應，等一下再按一次');foot()},21000)}catch(e){T.may=0;foot();toast('連不上，檢查網路後再試一次')}};
 $('pyes').onclick=async()=>{const T=ticket,k=T?.o.k;if(!T||$('pyes').disabled||T.done)return;T.done=true;$('pyes').disabled=true;const a=sent[k]={i:newId(),t:Date.now()};d.close();setBox.get(k)?.draw();
  try{await tellPrint('print',k,{sha:T.p.v.sha,bed:true},a.i)}catch(e){toast('連線不穩，先看這裡有沒有變成列印中，不要馬上再按')}loadSets()}}
