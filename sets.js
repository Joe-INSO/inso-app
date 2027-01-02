'use strict';
/* How many sets to print. The number goes to the shop computer, which makes the print files and sends them back locked. Uses $, el, toast, save from app.js and line, unseal, tellPc from talk.js. */
let sets=null,setAsk={},setPick={},setT=0,setRun=0;const setBox=new Map();
const hours=s=>{const h=Math.floor(s/3600),m=Math.round(s%3600/300)*5;return'約 '+(m===60?h+1+' 小時':(h?h+' 小時 ':'')+(m?m+' 分':'')).trim()};
async function loadSets(){clearTimeout(setT);if(!line||!setBox.size||document.hidden)return;const run=++setRun;
 try{const r=await fetch(line.root+'q.json',{cache:'no-store',referrerPolicy:'no-referrer'});if(!r.ok)throw Error('net');const j=await r.json(),p=j?await unseal(j):{d:'q',t:0,o:{}};if(run!==setRun||p.d!=='q')return;if(!sets||p.t>=sets.t)sets=p}catch(e){if(run===setRun&&!sets)for(const b of setBox.values())b.tell('連上網路才能選數量')}
 let busy=false;for(const [k,b] of setBox){const a=setAsk[k],s=sets?.o[k];if(a){if(s&&s.i===a.i){delete setAsk[k];delete setPick[k]}else if(Date.now()-a.t>25000){delete setAsk[k];toast('店裡的電腦沒有回應，確認它開著再按一次')}}
  if(sets)b.draw();busy=busy||printBusy()||setAsk[k]||s&&(s.s==='wait'||s.s==='work')}
 foot();clearTimeout(setT);if(busy)setT=setTimeout(loadSets,2500)}
/* one order: number, button, what was made */
function setsFor(o){const min=el('button',{textContent:'−'}),num=el('input',{type:'text',inputMode:'numeric',maxLength:2,autocomplete:'off'}),plus=el('button',{textContent:'＋'}),ok=el('button',{className:'main',textContent:'確定'}),info=el('p',{className:'what',textContent:'正在看選了幾組…'}),got=el('div',{className:'go'}),run=printFor(o);
 min.setAttribute('aria-label','少一組');plus.setAttribute('aria-label','多一組');num.setAttribute('aria-label','要印幾組');info.setAttribute('role','status');
 const first=Math.min(99,Math.max(1,parseInt(o.n)||1)),cur=()=>sets?.o[o.k],read=()=>{const n=parseInt(num.value);return n>=1&&n<=99?n:0};
 const state=()=>{const s=cur(),n=read(),a=setAsk[o.k];min.disabled=!sets||n<=1;plus.disabled=!sets||n>=99;num.disabled=!sets;ok.disabled=!sets||!n||!!a||!!s&&s.n===n&&s.s!=='fail';ok.textContent=a?'送出中…':'確定'};
 const pick=n=>{num.value=n;setPick[o.k]=n;state()};min.onclick=()=>pick(Math.max(1,(read()||2)-1));plus.onclick=()=>pick(Math.min(99,read()+1));
 num.oninput=()=>{num.value=num.value.replace(/\D/g,'');if(read())setPick[o.k]=read();state()};num.onblur=()=>{if(!read())pick(cur()?.n||first)};num.onkeydown=e=>{if(e.key==='Enter'&&!ok.disabled)ok.click()};
 ok.onclick=async()=>{const n=read();if(ok.disabled||!n)return;const a=setAsk[o.k]={i:newId(),t:Date.now()};state();try{await tellPc('sets',o.k,String(n),a.i)}catch(e){if(setAsk[o.k]===a)delete setAsk[o.k];toast('連不上，檢查網路後再試一次');state();return}loadSets()};
 let was='';const draw=()=>{const s=cur();run.draw(s);if(document.activeElement!==num)num.value=setPick[o.k]||s?.n||first;state();const j=JSON.stringify(s||0);if(j===was)return;was=j;got.replaceChildren();
  for(const x of o.slots||[])if(x.gram)x.gram.textContent='';
  if(!s){info.textContent='選好按「確定」，才會生成列印檔'+(o.n?'。客戶要 '+o.n:'');return}
  if(s.s==='wait'||s.s==='work'){info.textContent='正在生成 '+s.n+' 組的列印檔，通常要幾分鐘…';return}
  if(s.s!=='ok'){info.textContent=s.n+' 組的列印檔沒做成，再按一次「確定」試試';return}
  const plates=s.p.reduce((a,p)=>a+p.x,0),g=Object.values(s.g).reduce((a,b)=>a+b,0);info.textContent=s.n+' 組的列印檔好了：'+(plates>1?'分 '+plates+' 盤，':'1 盤，')+'要印'+hours(s.sec)+'，材料約 '+Math.round(g)+' 克';
  for(const x of o.slots||[])if(x.gram&&s.g[x[3]])x.gram.textContent='約 '+Math.max(1,Math.round(s.g[x[3]]))+' 克';
  for(const p of s.p){const n='（'+p.c+' 組'+(p.x>1?'，印 '+p.x+' 次':'')+'）',b=el('button',{className:'wide',textContent:'存列印檔'+n});b.onclick=()=>savePart(o,b,p,p.c+'組.gcode.3mf');got.append(b);if(p.m){const a=el('button',{className:'wide',textContent:'存 .3MF'+n});a.onclick=()=>savePart(o,a,p.m,p.c+'組.3mf');got.append(a)}}
  for(const [t,k,x] of [['存 .3MF（1 組）','m3','.3mf'],['存 .STL（1 組）','stl','.stl']])if(o[k]&&!(k==='m3'&&s.p.every(p=>p.m))){const b=el('button',{className:'wide',textContent:t});b.onclick=()=>save(o,b,k,x);got.append(b)}};
 setBox.set(o.k,{draw,tell:t=>{info.textContent=t;state()}});state();
 const box=el('div',{className:'sets'},el('div',{className:'pick'},el('b',{textContent:'要印幾組'}),el('div',{className:'step'},min,num,plus),ok),info,run.box,got);if(sets)draw();return box}
/* a locked file of f/ in pieces, checked and opened */
async function getPart(p,tell=()=>{}){const part=Array(p.k);let next=0,done=0;await Promise.all(Array.from({length:4},async()=>{while(next<p.k){const i=next++,r=await fetch(line.root+'f/'+p.f+'-'+i+'.json',{referrerPolicy:'no-referrer'}),s=r.ok&&await r.json();if(typeof s!=='string')throw Error('net');part[i]=Uint8Array.from(atob(s),x=>x.charCodeAt(0));tell(++done/p.k)}}));
  const a=new Uint8Array(await new Blob(part).arrayBuffer()),n=a.length-32;if(btoa(String.fromCharCode(...a.slice(n)))!==p.h||!await crypto.subtle.verify('HMAC',line.m,a.slice(n),a.subarray(0,n)))throw Error('key');
 return crypto.subtle.decrypt({name:'AES-CBC',iv:a.slice(0,16)},line.e,a.subarray(16,n))}
async function savePart(o,b,p,name){const was=b.textContent;b.disabled=true;b.textContent='下載中…';
 try{keep(new Blob([await getPart(p,x=>{b.textContent='下載中 '+Math.round(x*100)+'%'})],{type:'model/3mf'}),o.i+'-'+name);toast(name+' 存好了，用拓竹軟體打開它')}
 catch(e){toast('拿不到檔案，等一下再試一次');loadSets()}b.disabled=false;b.textContent=was}
document.addEventListener('visibilitychange',()=>loadSets());