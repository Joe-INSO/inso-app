'use strict';
/* "Tell me when a print is done" on this device. The address for notifications goes locked to the shop computer. Uses $, toast from app.js and line, tellPc from talk.js. */
const canBell='serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;let bellTold=false;
const bellSub=async()=>canBell&&(await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()||null;
const bellTell=s=>{const j=s.toJSON();return tellPc('push','',JSON.stringify({e:s.endpoint,p:j.keys.p256dh,a:j.keys.auth}))};
/* button only where it helps; a device that is already on repeats its address once per start, in case the computer was off */
async function bellLook(){if(!canBell||!line?.p)return;const s=Notification.permission==='granted'?await bellSub():null;$('bell').hidden=!!s;if(s&&!bellTold){bellTold=true;bellTell(s).catch(()=>{bellTold=false})}}
async function bellOn(){const b=$('bell');b.disabled=true;
 try{if(await Notification.requestPermission()!=='granted')return toast('這台裝置擋住了通知，到瀏覽器或手機設定裡允許後再按一次');
  const r=await navigator.serviceWorker.ready,s=await r.pushManager.getSubscription()||await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(line.p.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))});
  await bellTell(s);bellTold=true;b.hidden=true;toast('等一下會跳出「通知開好了」；沒看到的話，確認店裡的電腦開著')}
 catch(e){toast('通知沒有開成功，檢查網路後再按一次')}finally{b.disabled=false}}
async function bellOff(){const s=await bellSub().catch(()=>null);bellTold=false;if(!s)return;if(line)await tellPc('nopush','',s.endpoint).catch(()=>{});await s.unsubscribe().catch(()=>{})}
document.getElementById('bell').onclick=()=>bellOn();
