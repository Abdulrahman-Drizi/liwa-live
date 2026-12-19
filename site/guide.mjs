import {ar,t,localize} from './language.mjs';

import {festival} from './festival.mjs';
import {icon} from './icons.mjs';
document.querySelector('nav').innerHTML=['Map','Events','Discover','Sell'].map(label=>{
  const key=label.toLowerCase();
  return '<a href="#'+key+'">'+icon(key)+'<span>'+label+'</span></a>';
}).join('');
document.getElementById('references').innerHTML=icon('reference')+'<span>References</span>';
const api=location.hostname==='localhost'||location.hostname==='127.0.0.1'?location.origin:'https://liwa-live-community-api.onrender.com';
const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const base=[
 ['Palm & Thread','Weaving','Palm weaving demonstration','16:00','Follow the palm strips from the loom to the finished basket. Look for the braided rim and the two side handles.','Channel basket',95],
 ['Liwa Date Table','Dates','Meet the date grower','16:30','Taste two date varieties side by side and ask our grower how to tell them apart.','Tasting box',45],
 ['The Coffee Majlis','Coffee','Coffee roasting demonstration','17:00','Follow the roasted beans from the pan to the dallah.','Majlis coffee blend',55],
 ['Tarab stage','Performance','Evening performance','18:30','An open stage for the village evening programme.','',0],
 ['Shams wheel','Landmark','','','Look across the craft souk from the festival wheel.','',0]
].map(([name,craft,event,time,intro,product,price])=>({name,craft,event,time,intro,product,price}));
const auth=JSON.parse(localStorage.getItem('liwa-host-v2')||'null');
let host=auth,room=new URLSearchParams(location.search).get('room')||host?.room||'',profile={},status='Upcoming',sel=0,viewer=null,filter='All',savedOnly=false,mode='',preview=null,asset={},liveStamp='';
const legacy='liwa-guide-v1';
const firstRoom=localStorage.getItem('liwa-first-room');
if(room&&!firstRoom)localStorage.setItem('liwa-first-room',room);
const storeKey=room&&firstRoom&&firstRoom!==room?legacy+'-'+room:legacy;
const notes=JSON.parse(localStorage.getItem(storeKey)||'{}');
const btn=(s,id,primary=false)=>'<button id="'+id+'" class="'+(primary?'primary':'')+'">'+s+'</button>',act=(id,fn)=>{if($(id))$(id).onclick=async()=>{try{await fn()}catch(e){notify(e.message)}}};
let timer;function notify(s){$('notice').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('notice').textContent='',5500)}
function seller(i){return {...base[i],...(i===0?profile:{}),time:(i===0?profile.time:null)||notes[i]?.time||base[i].time}}
function flag(i,k){notes[i]||={};notes[i][k]=!notes[i][k];localStorage.setItem(storeKey,JSON.stringify(notes))}
const ownerHere=()=>!!room&&host?.room===room;
const joined=()=>room&&!ownerHere();
const visitor=()=>{
  const id='liwa-browser-'+room;
  if(!localStorage.getItem(id))localStorage.setItem(id,Array.from(crypto.getRandomValues(new Uint8Array(20)),b=>b.toString(16).padStart(2,'0')).join(''));
  return localStorage.getItem(id);
};
const endpoint=(name,body)=>request('/rooms/'+room+'/'+name,body);
const send=(name,body={})=>endpoint(name,{...body,visitor:visitor()});
const track=(kind,i=0)=>{if(i===0&&joined())send('track',{kind}).catch(()=>{})};
let scanLanding=location.hash.startsWith("#check-");
let fromMarket=false,nextRoute=null,market=false;
const box=$('tools');
function popup(title,html){
  box.innerHTML='<form method="dialog"><button aria-label="Close">×</button></form><h2>'+esc(title)+'</h2>'+html;
  if(!box.open)box.showModal();
  box.scrollTop=0;
}
function directions(ids){
  if(!ids.length)return;
  if(box.open)box.close();
  if(ids.includes(0))track('route');
  if(path()==='map'){
    $('place').hidden=true;refreshMap();viewer.focusPlace(null);viewer.plan(ids);
  }else{nextRoute=ids;location.hash='map'}
}
function planner(){
  popup('Plan my walk',`<p>Pick stops or set a budget for a suggested route.</p>
    <label>Budget · AED<input type="number" id="budget" min="0" value="150"></label>
    <div class="pick">${base.map((_,i)=>`<label><input type="checkbox" value="${i}" ${notes[i]?.saved?'checked':''}><span>${esc(seller(i).name)}</span><small>${i<3?'AED '+esc(seller(i).price):'Free'}</small></label>`).join('')}</div>
    <p class="hint">Suggestions prioritize live events, then saved places. The budget counts one item per shop.</p>
    <p id="total"></p><div class="actions"><button id="suggest">Suggest stops</button><button id="go" class="primary">Show route</button></div>`);
  const picks=[...box.querySelectorAll('.pick input')];
  let order=picks.filter(e=>e.checked).map(e=>+e.value);
  function sum(){
    $('total').textContent=order.map(i=>seller(i).name).join(' → ')+(order.length?' · AED '+order.reduce((n,i)=>n+(+seller(i).price||0),0):'');
    $('go').disabled=!order.length;
  }
  for(const el of picks)el.onchange=()=>{order=order.filter(i=>i!==+el.value);if(el.checked)order.push(+el.value);sum()};
  $('suggest').onclick=()=>{
    let budget=Math.max(0,+$('budget').value);
    const score=i=>(state(i)==='Live now'?10:0)+(notes[i]?.saved?5:0)+(i<3?2:0);
    order=[];
    for(const i of [0,1,2,3,4].sort((a,b)=>score(b)-score(a))){
      const price=+seller(i).price||0;
      picks[i].checked=price<=budget&&order.length<3;
      if(picks[i].checked){order.push(i);budget-=price}
    }
    sum();
  };
  $('go').onclick=()=>directions(order);sum();
}
async function poster(rotate=false){
  const data=await endpoint(rotate?'rotate':'poster',rotate?{}:undefined);
  popup('Check in at Tent 01',`<div class="printout"><small>Liwa Live · Tent 01</small><h3>${esc(seller(0).name)}</h3>
    <img class="qr" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(data.svg)}" alt="Scan to check in">
    <p>Scan with your phone camera or enter this code in the booth.</p><strong dir="ltr">${esc(data.code)}</strong></div>
    <div class="actions"><button id="print">Print QR</button><button id="rotateCode">Replace code</button></div>
    <p class="hint">Display at your stall. Replacing the code invalidates old posters.</p>`);
  $('print').onclick=()=>window.print();
  act('rotateCode',()=>{if(confirm(t('Invalidate the old poster?')))return poster(true)});
}
function checkin(code=''){
  if(!joined()){notify(t('Use the visitor link on another device.'));return}
  popup('Check in at Tent 01',`<p>Use the code displayed by the seller. This records one check-in per browser.</p>
    <label>Booth code<input id="code" dir="ltr" maxlength="12" autocomplete="off" value="${esc(code)}"></label>
    <button class="primary" id="verify">Confirm check-in</button><p role="status" id="outcome"></p>`);
  $('verify').onclick=async()=>{
    try{
      await send('check',{code:$('code').value.trim().toLowerCase()});
      if(!notes[0]?.scan)flag(0,'scan');
      $('verify').hidden=true;$('outcome').textContent=t('Code confirmed. Stamp added to your passport.');
    }catch(e){$('outcome').textContent=e.message}
  };
}
const threadHTML=([id,body,reply,created],sellerView)=>`<article class="thread"><small>${new Date(created).toLocaleString(ar?'ar-AE':'en-GB',{timeZone:'Asia/Dubai'})} UAE</small><p dir="auto">${esc(body)}</p>
 ${reply?'<b>Seller reply</b><p dir="auto">'+esc(reply)+'</p>':sellerView?`<textarea aria-label="Reply" maxlength="350"></textarea><button data-reply="${esc(id)}">Send reply</button>`:'<small>Awaiting reply</small>'}</article>`;
async function inbox(){
  const {threads}=await send('messages');
  popup('Ask the seller',`<p>${esc(seller(0).name)} · ${esc(seller(0).product)}</p><p class="hint">Only this browser and the seller can open this thread. Avoid personal details.</p>
   <label>Your question<textarea id="question" maxlength="350"></textarea></label>
   <div class="actions"><button class="primary" id="send">Send question</button><button id="refreshThread">Refresh replies</button></div>
   <p id="inboxState" role="status"></p>${threads.map(row=>threadHTML(row,false)).join('')}`);
  act('refreshThread',inbox);
  $('send').onclick=async()=>{
    $('send').disabled=true;
    try{await send('message',{body:$('question').value.trim(),souk:fromMarket});await inbox();$('inboxState').textContent=t('Question sent.')}
    catch(e){$('inboxState').textContent=e.message;$('send').disabled=false}
  };
}
async function impact(){
  const {stats,threads}=await endpoint('impact');
  const metrics={pin:'Map selections',open:'Booth opens',inspect:'Product opens',route:'Routes',save:'Saves',visit:'Self-reported visits',scan:'Code check-ins',linked:'Opened before check-in',message:'Visitors who asked',soukMessage:'From the souk',contact:'Contact clicks',demo:'Demo enquiries'};
  popup('Seller impact',`<div class="actions"><button id="reloadStats">Refresh</button><button id="getPoster">Booth QR</button></div>
    <p class="hint">Unique visitor browsers per action in this workspace. A code can be shared. These numbers do not prove presence or sales.</p>
    <section class="metrics">${Object.entries(metrics).map(([key,label])=>`<div><strong>${stats[key]||0}</strong><span>${label}</span></div>`).join('')}</section>
    <h3>Customer questions</h3>${threads.length?threads.map(row=>threadHTML(row,true)).join(''):'<p>No questions yet.</p>'}`);
  act('reloadStats',impact);act('getPoster',()=>poster());
  for(const el of box.querySelectorAll('[data-reply]'))el.onclick=async()=>{
    const reply=el.previousElementSibling.value.trim();
    if(!reply)return;
    try{await endpoint('reply',{id:el.dataset.reply,reply});await impact()}
    catch(e){el.textContent=e.message}
  };
}
function passport(){
  popup('My Liwa passport',`<p>Mark a visit at each stop to unlock its story. A booth code earns a separate stamp.</p>
  ${base.map((s,i)=>`<a class="stamp" href="#tent-${i+1}"><strong>${notes[i]?.visited||notes[i]?.scan?'✓':'○'} ${esc(seller(i).name)}</strong>
    ${notes[i]?.scan?'<small>Code confirmed</small>':''}
    <span>${notes[i]?.visited||notes[i]?.scan?esc(s.intro):'Explore'}</span></a>`).join('')}`);
  for(const el of box.querySelectorAll('a'))el.onclick=()=>box.close();
}

function state(i){return i===0?status:i===4?'Landmark':i===1?'Shop':'Upcoming'}
function path(){return location.hash.slice(1)||'map'}
function share(){const u=new URL(location.href);u.search='';if(room)u.searchParams.set('room',room);u.hash='map';return u.href}
async function request(endpoint,body,method){
 const r=await fetch(api+endpoint,{method:method||(body?'POST':'GET'),headers:{...(body?{'Content-Type':'application/json'}:{}),...(host?.room===room&&host?.key?{Authorization:'Bearer '+host.key}:{})},body:body?JSON.stringify(body):undefined});
 const data=await r.json();if(!r.ok)throw Error(data.error||'Request failed. Try again.');return data
}
async function sync(){if(!room)return;const data=await request('/rooms/'+room);const stamp=JSON.stringify(data);if(stamp===liveStamp)return;const initial=!liveStamp;liveStamp=stamp;profile=data.profile;status=data.status;if(document.querySelector('.world'))refreshMap();else if(path()!=='sell'||initial&&!document.querySelector('.editor :focus'))render()}
async function createRoom(){host=await request('/rooms',{});room=host.room;localStorage.setItem('liwa-host-v2',JSON.stringify(host));history.replaceState(null,'','?room='+room+'#sell');await sync();render()}
function page(label,title,content){
  const heading=title?'<small>'+label+'</small><h1>'+title+'</h1>':'';
  $('main').innerHTML='<section class="page">'+heading+content+'</section>';
}
function scene(){return '<div class="scene" id="scene"><canvas aria-label="Interactive three-dimensional model" id="canvas"></canvas></div>'}
function dispose(){window.speechSynthesis?.cancel();viewer?.destroy();viewer=null}
function glbView(data){const target=$('scene');target.replaceChildren();const el=document.createElement('model-viewer');el.setAttribute('camera-controls','');el.setAttribute('ar','');el.setAttribute('ar-modes','webxr scene-viewer quick-look');el.setAttribute('alt','Seller supplied model');el.setAttribute('src','data:model/gltf-binary;base64,'+data);target.append(el);if(!document.querySelector('#model-loader')){const s=document.createElement('script');s.type='module';s.id='model-loader';s.src='https://cdn.jsdelivr.net/npm/@google/model-viewer@4.0.0/dist/model-viewer.min.js';document.head.append(s)}}
const artwork=['loom','souk','coffee','stage','wheel'];
const symbols=['loom','dates','coffee','music','wheel'];
const imageOf=i=>esc((i===0&&seller(i).photo)||'assets/'+artwork[i]+'.jpg');
const uiButton=(id,name,label)=>'<button id="'+id+'" aria-label="'+label+'" title="'+label+'">'+icon(name)+'</button>';
let refreshMap,welcomed=false;
const welcome=$('welcome');
welcome.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
function map(){
  $('main').innerHTML=`
  <section class="world">
    <button id="help" aria-label="How Liwa Live works" title="How Liwa Live works">?</button>
    <canvas id="canvas" tabindex="0" aria-label="Interactive Liwa festival model"></canvas>
    <div id="trail" hidden><svg width="100%" height="100%"><path id="ribbon" fill="none"/><use href="#ribbon"/></svg></div>
    <button id="planner">${icon('map')}Plan my walk</button>
    <div id="directions" hidden><span id="pointer">↑</span><div><button id="waypoint"></button><div id="remaining"></div></div><button id="nextStop">Next</button><button id="stopTrail" aria-label="End route">×</button></div>
    <div class="loading"><div class="sunrise"></div><strong>Liwa International Festival</strong><span>Opening the village…</span></div>
    <div class="pins">${base.map((_,i)=>`
      <button class="pin" data-i="${i}">${icon(symbols[i])}<span></span><small></small></button>`).join('')}
      <span class="pin dune">Tal Moreeb</span>
    </div>
    <div class="mode" aria-label="Map mode">
      <button id="overview" aria-pressed="true">${icon('map')}Overview</button>
      <button id="walk" aria-pressed="false">${icon('walk')}Walk</button>
    </div>
    <button id="skip">Skip tour ${icon('arrow')}</button>
    <div class="controls">
      <div class="zoom"><button id="plus" aria-label="Zoom in">+</button><button id="minus" aria-label="Zoom out">−</button></div>
      ${uiButton('reset','reset','Reset view')}${uiButton('list','list','List of venues')}
      <button id="motion" aria-label="Pause animation" aria-pressed="false">${icon('pause')}${icon('play')}</button>
    </div>
    <div class="walk-ui"><div id="stick" role="group" aria-label="Drag to walk"><span></span></div>
    <p><span>WASD or joystick to move</span><b>Joystick to move</b> · Drag to look · Tap a booth</p></div>
    <aside class="sheet" id="place" aria-label="Selected venue" hidden>
      <div class="sheet-text"><small></small><h2></h2><p></p><div class="story"></div></div>
      <button class="primary" id="enter"></button><button id="navigate">Navigate here</button>
      <button class="dismiss" aria-label="Close place card">${icon('close')}</button>
    </aside>
    <p class="gesture">Drag to move · Pinch to zoom · Tap a label</p>
    <div class="caption">Liwa International Festival · Illustrative map</div>
  </section>`;
  const world=document.querySelector('.world'),panel=world.querySelector('.sheet');
  const pins=[...world.querySelectorAll('.pin')];
  $('help').onclick=()=>welcome.showModal();
  if(!nextRoute&&!welcomed&&!new URLSearchParams(location.search).has('room')){
    welcomed=true;
    welcome.showModal();
  }
  refreshMap=()=>{
    const choice=seller(sel);
    pins.slice(0,5).forEach((pin,i)=>{
      pin.setAttribute('aria-expanded',String(sel===i&&!panel.hidden));
      pin.setAttribute('aria-controls','place');
      pin.classList.toggle('live',state(i)==='Live now');
      pin.querySelector('span').textContent=seller(i).name;
      pin.querySelector('small').textContent=i===4?'Ferris wheel':state(i)+' · '+seller(i).craft;
    });
    panel.setAttribute('aria-label',choice.name);
    panel.querySelector('small').textContent=(sel<3?'Tent ':'Venue ')+String(sel+1).padStart(2,'0')+'  /  '+state(sel);
    panel.querySelector('h2').textContent=choice.name;
    panel.querySelector('p').textContent=(choice.event||choice.craft)+(choice.time?' · '+choice.time+' UAE':'');
    panel.querySelector('.story').textContent=choice.intro;
    $('enter').innerHTML=(sel<3?'Explore booth':'Explore venue')+icon('arrow');
    
  };
  function closePlace(){
    panel.hidden=true;
    refreshMap();
    viewer?.focusPlace(null);
  }
  function choose(i){
    if(panel.hidden||i!==sel)track('pin',i);
    if(!panel.hidden&&i===sel)return closePlace();
    sel=i;
    panel.hidden=false;
    refreshMap();
    viewer.focusPlace(i);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      panel.animate([{opacity:0,translate:'0 -5px'},{opacity:1,translate:'0 0'}],{duration:180});
  }
  pins.slice(0,5).forEach((pin,i)=>pin.onclick=()=>choose(i));
  world.querySelector('.dismiss').onclick=()=>{closePlace();pins[sel].focus({preventScroll:true})};
  world.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!panel.hidden){e.stopPropagation();closePlace();pins[sel].focus({preventScroll:true})}
    if(e.key==='Tab'&&!e.shiftKey&&!panel.hidden&&e.target===pins[sel]){e.preventDefault();$('enter').focus()}
  });
  world.addEventListener('pointerdown',()=>world.classList.add('interacted'),{once:true});
  refreshMap();
  viewer=festival($('canvas'),'atlas',pins,()=>notify('3D unavailable. Choose a venue from the list.'),
    i=>i==null?closePlace():choose(i));
  for(const id of ['walk','overview'])$(id).addEventListener('click',closePlace);
  act('planner',planner);
  act('navigate',()=>directions([sel]));
  if(nextRoute){welcomed=true;viewer.plan(nextRoute);nextRoute=null}
  act('plus',()=>viewer.zoom(1.25));
  act('minus',()=>viewer.zoom(.8));
  act('reset',()=>{closePlace();viewer.reset()});
  act('list',()=>{filter='All';savedOnly=false;market=false;location.hash='discover'});
  act('enter',()=>location.hash='tent-'+(sel+1));
}
async function booth(i){
  sel=i;
  if(!scanLanding)track('open',i);
  if(mode==='product')track('inspect',i);
  const s=seller(i),product=mode==='product',still=mode==='still',venue=i>2;
  const showProduct=i===0&&!s.glb;
  page('','',`
  <a class="back" href="#map">← Festival map</a>
  <div class="booth">
    <div class="viewer-panel">
      ${scene()}
      <div class="view-tabs">
        ${i===0?`<button id="inside" aria-pressed="${!product&&!still}">Booth</button>
        <button id="product" aria-pressed="${product}">${s.productGlb?'Inspect product':'Inspect basket'}</button>
        <button id="still" aria-pressed="${still}">${s.photo?'Photo':'Still view'}</button>`:''}
        ${!still?btn('Rotate','turn'):''}
      </div>
    </div>
    <div class="story">
      ${i===0&&status==='Live now'?'<p class="onair"><i></i><b>Live now</b><span>Demonstration in progress</span></p>':''}
      <small>${venue?'Venue':'Tent'} 0${i+1} · ${esc(s.craft)} · Sample</small>
      <h1>${esc(s.name)}</h1>
      <p>${esc(s.intro)}</p>
      <button id="speak" class="link">${icon('sound')}Hear introduction</button>
      ${s.event?`<div class="showtime">${icon('clock')}<span>${esc(s.event)}<br><strong>${esc(s.time)} UAE · ${esc(i===0?status:'Upcoming')}</strong></span></div>`:''}
      ${s.product?`<h2>${esc(s.product)}</h2><p>${esc(s.description||(i===0?'Woven sides, braided rim and two loop handles.':''))}</p><strong>AED ${esc(s.price)} · Sample price</strong>`:''}
      <div class="actions">
        ${venue?'':btn('Enquire','enquire',true)}
        <button id="save"></button><button id="visit"></button>
        ${i===0&&joined()?btn('Booth check-in','check')+btn('Ask the seller','ask'):''}
        ${btn('Navigate here','navigate')}
      </div>
      <div id="enquiry"></div>
      ${i===0?btn('Why explore in 3D?','why'):''}
    </div>
  </div>`);
  act('navigate',()=>directions([i]));
  act('check',()=>checkin());act('ask',inbox);
  const target=$('scene');
  if(product&&s.productGlb)glbView(s.productGlb);
  else if(still&&s.photo)target.innerHTML='<img alt="Seller product photo" src="'+esc(s.photo)+'">';
  else if(!product&&!still&&s.glb)glbView(s.glb);
  else{
    const kind=product||still?'product':artwork[i];
    target.style.setProperty('--poster','url(assets/'+kind+'.jpg)');
    const pins=[];
    if(showProduct&&!product&&!still){
      const pin=document.createElement('button');
      pin.className='itempin';
      pin.textContent=s.productGlb?'Inspect product ↗':'Inspect basket ↗';
      pin.onclick=()=>{mode='product';render()};
      pins.push(pin);target.append(pin);
    }
    if(still&&s.productGlb)target.innerHTML='<p class="hint">No product photo supplied. Choose Inspect product to view the generated shape.</p>';
    else if(still)target.innerHTML='<img src="assets/product.jpg" alt="Still render of the woven basket">';
    else viewer=festival($('canvas'),kind,pins);
  }
  act('turn',()=>{
    const el=target.querySelector('model-viewer');
    if(el)el.cameraOrbit=(el.getCameraOrbit().theta+.6)+'rad auto auto';
    else viewer?.turn();
  });
  act('speak',()=>{
    if(!window.speechSynthesis)throw Error('Audio is unavailable on this device.');
    speechSynthesis.cancel();
    const speech=new SpeechSynthesisUtterance(t(s.intro));
    speech.lang=/[ء-ي]/.test(t(s.intro))?'ar-AE':'en-US';speechSynthesis.speak(speech);
  });
  for(const name of ['product','still','inside'])act(name,()=>{mode=name;render()});
  function flags(){
    $('save').textContent=notes[i]?.saved?'Saved ✓':venue?'Save venue':'Save seller';
    $('visit').textContent=notes[i]?.visited?'Visited ✓':'Mark visited';
    $('save').setAttribute('aria-pressed',String(!!notes[i]?.saved));
    $('visit').setAttribute('aria-pressed',String(!!notes[i]?.visited));
  }
  flags();
  for(const [id,k] of [['save','saved'],['visit','visited']])act(id,()=>{
    flag(i,k);if(notes[i][k])track(id,i);flags();
    if(id==='save')notify(t(notes[i].saved?'Saved. Find it under Discover → Saved sellers.':'Removed from saved sellers.'));
  });
  act('why',()=>$('evidence').showModal());
  act('enquire',()=>{
    $('enquiry').innerHTML='<h3>Contact after Liwa</h3><p>'+esc(s.product)+' · '+esc(s.name)+'</p>'+(s.contact?'<a id="outgoing" href="'+esc(s.contact)+'" target="_blank" rel="noreferrer">Open seller’s enquiry link ↗</a>':'<p>This demo records your interest on this device.</p>'+btn('Confirm demo enquiry','confirm'));
    if($('outgoing'))$('outgoing').onclick=()=>{track('contact',i);if(!notes[i]?.contactOpened)flag(i,'contactOpened')};
    act('confirm',()=>{track('demo',i);if(!notes[i]?.enquired)flag(i,'enquired');$('enquiry').textContent='Demo enquiry recorded.'});
    $('enquiry').scrollIntoView({block:'nearest'});
  });
}
function events(){
  const groups=['Live now','Upcoming','Finished'];
  const shows=base.map((_,i)=>({...seller(i),i,status:i===0?status:'Upcoming'})).filter(s=>s.event).sort((a,b)=>a.time.localeCompare(b.time));
  page('Sample programme · UAE time','Events',groups.map(group=>{
    const items=shows.filter(s=>s.status===group);
    if(!items.length)return '';
    return `<section class="programme"><h2>${group}</h2>${items.map(s=>`
      <a href="#tent-${s.i+1}" class="event-row">
        <time>${esc(s.time)}</time>
        <img src="${imageOf(s.i)}" alt="">
        <div><strong>${esc(s.event)}</strong><span>${esc(s.name)} · ${s.i===3?'Stage':'Tent 0'+(s.i+1)}</span></div>
        ${icon('arrow')}
      </a>`).join('')}</section>`;
  }).join('')+(host?.room===room&&room?'<a class="btn" href="#sell">Manage demonstration</a>':''));
}
function discover(){
  const options=['All',...base.map(b=>b.craft)];
  page('Sample sellers & places','Discover',`
    <div class="switches"><button id="souk" aria-pressed="${market}">${icon('sell')}${market?'Festival directory':'After Liwa · Souk'}</button><button id="passport">My Liwa passport</button></div>
    ${market?'<section class="souk"><small>After Liwa</small><h2>Bring the souk home</h2><p>Revisit products, ask about a custom order or contact a maker after the festival.</p></section>':''}
    <div class="filters">
      <label><select id="filter" aria-label="Craft">${options.filter(k=>!market||!['Performance','Landmark'].includes(k)).map(k=>'<option value="'+k+'" '+(k===filter?'selected':'')+'>'+(k==='All'?'All crafts':k)+'</option>').join('')}</select></label>
      <button id="saved" aria-pressed="${savedOnly}">${icon('save')}${savedOnly?'Show all':'Saved sellers'}</button>
    </div>
    <div class="market-grid">${base.map((_,i)=>{
      const s=seller(i);
      if(market&&i>2)return '';
      if((filter!=='All'&&filter!==s.craft)||(savedOnly&&!notes[i]?.saved))return '';
      return `<article class="market-card">
        <a href="#tent-${i+1}" aria-label="Explore ${esc(s.name)}" class="art"><img src="${imageOf(i)}" alt=""></a>
        <button class="bookmark" data-i="${i}" aria-pressed="${!!notes[i]?.saved}" aria-label="Save ${esc(s.name)}">${icon('save')}</button>
        <div class="card-body"><small>${esc(s.craft)} · ${i<3?'Tent 0'+(i+1):'Venue'}</small>
        <h2>${esc(s.name)}</h2><p>${esc(s.product||s.event||s.intro)}${s.product?' · AED '+esc(s.price):''}</p>
        ${market&&joined()&&i===0?'<button id="soukAsk">Ask the seller</button>':''}
        <a class="card-link" href="#tent-${i+1}">${i<3?'Explore booth':'Explore venue'} ${icon('arrow')}</a></div>
      </article>`;
    }).join('')}</div>
    <button id="why">Why explore in 3D?</button>`);
  if(!document.querySelector('.market-card'))document.querySelector('.market-grid').textContent='No saved places here yet. Tap a bookmark to save a place.';
  act('souk',()=>{market=!market;filter='All';savedOnly=false;render()});
  act('passport',passport);
  act('soukAsk',()=>{fromMarket=true;return inbox()});
  for(const a of document.querySelectorAll('.market-card a'))a.onclick=()=>{fromMarket=market};
  $('filter').onchange=e=>{filter=e.target.value;render()};
  for(const el of document.querySelectorAll('.bookmark'))el.onclick=()=>{
    const i=Number(el.dataset.i);flag(i,'saved');if(notes[i].saved)track('save',i);
    notify(t(notes[i].saved?'Saved. Tap Saved sellers to see your list.':'Removed from saved sellers.'));
    if(savedOnly)render();else el.setAttribute('aria-pressed',String(notes[i].saved));
  };
  act('saved',()=>{savedOnly=!savedOnly;filter='All';render()});
  act('why',()=>$('evidence').showModal());
}
function field(k,label,v,type='text'){return '<label>'+label+'<input id="'+k+'" type="'+type+'" value="'+esc(v)+'"></label>'}
function readFile(f){return new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)})}
async function sell(){
  const owner=host?.room===room&&!!room,s=seller(0);
  if(!owner){
    page('Seller studio','Sell at Liwa',`
      <section class="card welcome"><img src="assets/loom.jpg" alt="Weaving booth">
        <div><h2>Open your demo booth</h2>
        <p>Start a weaving demonstration and share a visitor link with a second phone.</p>
        ${btn('Create demo workspace','create',true)}
        <p class="hint">This browser keeps your editing access.</p></div>
      </section>`);
    act('create',async()=>{
      const button=$('create');
      button.disabled=true;button.textContent='Opening studio…';
      try{await createRoom()}finally{button.disabled=false;button.textContent='Create demo workspace'}
    });
    return;
  }
  const link=share();
  page('Seller studio · Demo','Your booth',`
    <div class="studio">
      <section class="card host">
        <small>Weaving · Tent 01</small><h2>${esc(s.name)}</h2>
        <div class="share"><a href="${esc(link)}">${esc(link)}</a>
          <button id="copy">${icon('copy')}Copy visitor link</button>
        </div>
        <div class="actions"><button id="impact" class="primary">Seller impact</button><button id="poster">Booth QR</button></div>
        <p class="hint">Open Seller impact to read and reply to questions.</p>
        <h3>Palm weaving demonstration</h3>
        <p class="sign"></p>
        <div class="actions">${btn('Start demonstration','start',true)}${btn('Finish demonstration','finish')}</div>
        <details><summary>Change start time</summary>
          ${field('delayTime','New start · UAE time',s.time,'time')}
          ${btn('Delay demonstration','delay')}
        </details>
      </section>
      <section class="card editor">
        <h2>Edit profile</h2>
        <p class="hint">Anyone with your visitor link can already see this booth. Changes here stay private until you publish them.</p>
        ${field('name','Seller name',s.name)}
        <label>Introduction<textarea maxlength="400" id="intro" rows="3">${esc(s.intro)}</textarea></label>
        <button class="link" id="draftIntro">Draft introduction from product</button>
        <div class="pair">${field('productName','Product',s.product)}${field('price','Price · AED',s.price,'number')}</div>
        ${field('description','Description',s.description||'Woven palm basket with two handles')}
        ${field('time','Demo start · UAE time',s.time,'time')}
        ${field('contact','Enquiry link · optional',s.contact||'','url')}
        <label>Product photo · optional<input type="file" id="photo" accept="image/jpeg,image/png,image/webp"></label>
        <label>Booth source<select id="source"><option>Prepared weaving booth</option><option>Upload GLB</option><option>Reconstruct from phone photos</option></select></label>
        <div id="sourceDetails"></div>
        ${btn('Preview before publishing','preview',true)}
        <div id="draft"></div>
      </section>
    </div>`);
  act('impact',impact);act('poster',()=>poster());
  act('draftIntro',()=>{
    const product=$('productName').value.trim(),name=$('name').value.trim();
    if(!product||!name)return notify(t('Add a seller and a product first.'));
    $('intro').value=ar?'مرحباً بكم في '+name+'! تعرّفوا على '+product+' واسألونا عن الطلبات الخاصة بعد المهرجان.':'Welcome to '+name+'! Come see our '+product+' up close and ask us about custom orders after the festival.';
    invalidate();
  });
  function showStatus(){
    const sign=document.querySelector('.sign');
    sign.textContent=status+' · '+seller(0).time+' UAE';
    sign.classList.toggle('on',status==='Live now');
    $('start').hidden=status==='Live now';
    $('finish').hidden=status!=='Live now';
  }
  showStatus();
  act('copy',async()=>{await navigator.clipboard.writeText(link);notify('Visitor link copied')});
  let revision=0;
  function invalidate(){
    revision++;
    preview=null;
    viewer?.destroy();viewer=null;
    $('draft').replaceChildren();
  }
  document.querySelector('.editor').oninput=invalidate;
  for(const [id,st] of [['start','Live now'],['finish','Finished'],['delay','Upcoming']])act(id,async()=>{
    const button=$(id);button.disabled=true;
    try{
      await request('/rooms/'+room+'/event',{status:st,time:$('delayTime').value});
      await sync();
      if(!$('start'))return;
      if(id==='delay'){$('time').value=seller(0).time;invalidate()}
      showStatus();notify('Programme updated');
    }finally{button.disabled=false}
  });
 $('source').value=s.glb?'Upload GLB':'Prepared weaving booth';
 function source(){
   invalidate();
   const n=$('source').selectedIndex;
   const target=$('sourceDetails');
   target.innerHTML=n===1?'<label>Self-contained GLB 2.0 (up to 3 MB)<input type="file" id="model" accept=".glb"></label>':n===2?`
      <h3>Build a 3D product</h3>
      <p>Photograph one item against a plain background. Keep the entire item in frame and the lighting consistent. Add the front and at least one more angle.</p>
      <p class="hint">Hunyuan3D estimates shape only. The booth stays the same. Add a product photo above to show colors and patterns.</p>
      <div id="views">${['Front','Back','Left','Right'].map(side=>'<label>'+side+'<input type="file" accept="image/jpeg,image/png,image/webp"></label>').join('')}</div>
      <label class="consent"><input id="consent" type="checkbox">I own these images and agree to send them to Tencent’s public Hugging Face Space. No people or sensitive details.</label>
      <p class="hint">Shared free GPU · up to 3 attempts per day across the demo. A generation can take several minutes.</p>
      <div class="actions"><button id="submitJob" disabled>Generate shape</button><button id="jobStatus">Check status</button></div>
      <p id="jobMsg" role="status">Checking availability…</p>`:'<p>Original weaving booth template with loom and display table.</p>';
   if(n!==2)return;
   const msg=$('jobMsg'),submit=$('submitJob'),fields=[...$('views').querySelectorAll('input')];
   const path='/rooms/'+room+'/job';
   let epoch=0;
   asset={};
   function display(result,id){
     if(!msg.isConnected||id!==epoch)return;
     submit.disabled=false;
     if(result.status==='READY'){
       asset.reconstructed=result.model;
       msg.textContent='3D shape ready. Select Preview before publishing below.';
     }else if(result.status==='FAILED')msg.textContent=result.message;
     else if(result.status==='EMPTY')msg.textContent='Ready for photos.';
     else{
       submit.disabled=true;
       msg.textContent=({UPLOADING:'Sending photos…',QUEUED:'Waiting for the GPU or generating your model…',DOWNLOADING:'Checking the model…'})[result.status]||'Starting…';
       setTimeout(()=>{if(msg.isConnected&&id===epoch)check(id)},5000);
     }
   }
   async function check(id){
     try{display(await request(path),id)}
     catch(e){if(id===epoch)msg.textContent=e.message+' Use Check status to reconnect.'}
   }
   check(epoch);
   for(const field of fields)field.onchange=()=>{
     epoch++;asset={};submit.disabled=false;
     msg.textContent='Views changed. Generate a new shape before previewing.';
   };
   act('jobStatus',()=>check(++epoch));
   act('submitJob',async()=>{
     const files=fields.map(input=>input.files[0]);
     if(!files[0]||files.filter(Boolean).length<2||!$('consent').checked){
       msg.textContent='Choose a front photo, another angle and confirm consent.';return
     }
     invalidate();
     const id=++epoch;
     submit.disabled=true;asset={};msg.textContent='Preparing photos…';
     try{
       const photos=[];
       for(const file of files){
         if(!file){photos.push(null);continue}
         if(file.size>15000000)throw Error('Choose images under 15 MB each.');
         const img=await createImageBitmap(file);
         const c=document.createElement('canvas'),scale=Math.min(1,960/Math.max(img.width,img.height));
         c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);
         const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);
         ctx.drawImage(img,0,0,c.width,c.height);img.close();
         photos.push(c.toDataURL('image/jpeg',.86));
       }
       if(id!==epoch||!msg.isConnected)return;
       if(!$('consent').checked)throw Error('Confirm consent to send the images.');
       display(await request(path,{photos,consent:true}),id);
     }catch(e){if(id===epoch){submit.disabled=false;msg.textContent=e.message+' Check status before retrying.'}}
   });
 }
 $('source').onchange=source;source();
 act('preview',async()=>{invalidate();const stamp=revision;const data=Object.fromEntries(['name','intro','description','price','time','contact'].map(k=>[k,$(k).value]));data.product=$('productName').value;
 const photo=$('photo').files[0];if(photo?.size>1e6)throw Error('Choose a photo under 1 MB.');data.photo=photo?await readFile(photo):s.photo;
 const n=$('source').selectedIndex;if(n===1){const f=$('model')?.files[0];if(f){if(f.size>3e6)throw Error('Choose a model under 3 MB.');data.glb=(await readFile(f)).split(',')[1]}else data.glb=s.glb;if(!data.glb)throw Error('Select a GLB first.');const h=atob(data.glb.slice(0,28));if(!h.startsWith('glTF')||h.charCodeAt(4)!==2)throw Error('Invalid GLB 2.0 header.');const bytes=Uint8Array.from(atob(data.glb),v=>v.charCodeAt(0)),view=new DataView(bytes.buffer);const meta=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+view.getUint32(12,true))));if(!meta.meshes?.length||[...(meta.images||[]),...(meta.buffers||[])].some(x=>'uri' in x))throw Error('Embed all buffers and images before previewing.')}
 if(n!==2&&s.productGlb)data.productGlb=s.productGlb;
 if(n===2){if(!asset.reconstructed)throw Error('A completed product job is required.');data.productGlb=asset.reconstructed}
 if(stamp!==revision||!$('draft'))return;preview=data;$('draft').innerHTML='<h3>'+esc(data.name)+'</h3><p>'+esc(data.intro)+'</p>'+scene()+'<p>'+esc(data.product)+' · AED '+esc(data.price)+'</p>'+btn('Publish this preview','publish',true);
 if(data.glb||data.productGlb)glbView(data.glb||data.productGlb);else{$('scene').classList.add('loom-scene');viewer?.destroy();viewer=festival($('canvas'),'loom')};$('draft').scrollIntoView({block:'center'});
 act('publish',async()=>{
   const button=$('publish');
   if(!preview||stamp!==revision)return;
   button.disabled=true;
   try{
     await request('/rooms/'+room+'/profile',preview);
     await sync();
     notify('Published to the visitor link');
     if(stamp===revision&&path()==='sell')location.hash='tent-1';
   }finally{button.disabled=false}
 })})
}
function render(){if(path()==='map'||path()==='events')fromMarket=false;if(box.open&&path()!=='tent-1')box.close();if(path()!=='map'&&welcome.open)welcome.close();dispose();const p=path();document.body.dataset.page=p.startsWith('tent-')?'booth':p;document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('current',a.hash==='#'+(p.startsWith('tent-')?'map':p)));if(p==='events')events();else if(p==='discover'||p==='saved'){if(p==='saved')savedOnly=true;discover()}else if(p==='sell')sell();else if(/^tent-[1-5]$/.test(p))booth(Number(p.slice(-1))-1);else if(/^check-[a-f0-9]{12}$/.test(p)){
    history.replaceState(null,'',location.search+'#tent-1');
    booth(0);checkin(p.slice(6));
  }else map()}
localize();
window.addEventListener('hashchange',()=>{scanLanding=location.hash.startsWith("#check-");mode='';render();window.scrollTo(0,0)});render();sync().catch(()=>notify('Live updates unavailable. Showing the sample programme.'));setInterval(()=>sync().catch(()=>{}),3500)

$('references').onclick=()=>$('sources').showModal();
